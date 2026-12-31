const crypto = require('crypto');
const Razorpay = require('razorpay');
const Reservation = require('../models/Reservation');
const PaymentTransaction = require('../models/PaymentTransaction');
const { generateTransactionId } = require('../utils/idGenerator');

const getRazorpayCredentials = () => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  const mode = process.env.RAZORPAY_MODE === 'live' ? 'live' : 'test';
  return {
    configured: Boolean(keyId && keySecret),
    keyId,
    keySecret,
    mode,
  };
};

const createRazorpayClient = () => {
  const { configured, keyId, keySecret, mode } = getRazorpayCredentials();
  if (!configured) {
    return null;
  }
  return {
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
    keyId,
    keySecret,
    mode,
  };
};

const getPaymentConfig = async (_req, res) => {
  const { configured, keyId, mode } = getRazorpayCredentials();
  res.json({
    success: true,
    data: {
      gateway: 'razorpay',
      configured,
      mode,
      keyId: configured ? keyId : null,
      currency: 'INR',
      ...(configured
        ? {}
        : {
            message:
              'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend environment variables.',
          }),
    },
  });
};

const createOrder = async (req, res, next) => {
  try {
    const rzp = createRazorpayClient();
    if (!rzp) {
      return res.status(503).json({
        success: false,
        code: 'RAZORPAY_NOT_CONFIGURED',
        message:
          'Payment gateway is not configured on the server. Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET.',
      });
    }

    const resIdUpper = req.body.reservationId.toUpperCase();
    const reservation = await Reservation.findOne({ reservationId: resIdUpper });

    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }
    if (req.user.userType !== 'A' && reservation.userId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Access denied to this reservation.' });
    }
    if (reservation.paymentStatus === 'Paid' && reservation.bookingStatus !== 'Pending Payment') {
      return res.status(400).json({
        success: false,
        message: 'This reservation has already been paid and confirmed.',
      });
    }
    if (reservation.bookingStatus === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot process payment for a cancelled reservation.',
      });
    }

    // Re-check vehicle availability before creating Razorpay order
    const overlap = await Reservation.findOne({
      vehicleId: reservation.vehicleId,
      journeyDateStr: reservation.journeyDateStr,
      reservationId: { $ne: reservation.reservationId },
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    });

    if (overlap) {
      return res.status(409).json({
        success: false,
        message: `Sorry, this vehicle was just booked by another customer on ${reservation.journeyDateStr}.`,
      });
    }

    const amountPaise = Math.round(reservation.totalFare * 100);
    const order = await rzp.client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: reservation.reservationId,
      notes: {
        reservationId: reservation.reservationId,
        userId: reservation.userId,
        vehicleId: reservation.vehicleId,
        journeyDate: reservation.journeyDateStr,
      },
    });

    res.json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: rzp.keyId,
        mode: rzp.mode,
        reservationId: reservation.reservationId,
        prefill: {
          name: reservation.customerSnapshot?.name || '',
          email: reservation.customerSnapshot?.emailId || '',
          contact: reservation.customerSnapshot?.mobileNo || '',
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const rzp = createRazorpayClient();
    if (!rzp) {
      return res.status(503).json({
        success: false,
        code: 'RAZORPAY_NOT_CONFIGURED',
        message: 'Payment gateway is not configured on the server.',
      });
    }

    const { reservationId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const resIdUpper = reservationId.toUpperCase();

    const reservation = await Reservation.findOne({ reservationId: resIdUpper });
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }
    if (req.user.userType !== 'A' && reservation.userId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Access denied to this reservation.' });
    }

    // Prevent duplicate payment processing
    const existingSuccessTxn = await PaymentTransaction.findOne({
      razorpayPaymentId: razorpay_payment_id,
      status: 'SUCCESS',
    }).lean();

    if (existingSuccessTxn) {
      return res.json({
        success: true,
        message: 'Payment already verified for this reservation.',
        data: {
          reservation,
          transaction: existingSuccessTxn,
        },
      });
    }

    if (reservation.paymentStatus === 'Paid' && reservation.bookingStatus !== 'Pending Payment') {
      return res.status(400).json({
        success: false,
        message: 'This reservation has already been paid.',
      });
    }

    // 1. Verify HMAC-SHA256 signature from Razorpay
    const expectedSignature = crypto
      .createHmac('sha256', rzp.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const isSignatureValid = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'utf8'),
      Buffer.from(razorpay_signature, 'utf8')
    );

    if (!isSignatureValid) {
      const failTxnId = await generateTransactionId();
      await PaymentTransaction.create({
        transactionId: failTxnId,
        reservationId: resIdUpper,
        userId: req.user.userId,
        gateway: 'RAZORPAY',
        gatewayMode: rzp.mode,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignatureVerified: false,
        amount: reservation.totalFare,
        transactionType: 'PAYMENT',
        status: 'FAILED',
        failureReason: 'Invalid Razorpay payment signature',
        processedAt: new Date(),
      });

      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed. Transaction rejected.',
      });
    }

    // 2. Verify payment status directly with Razorpay API
    const rzpPayment = await rzp.client.payments.fetch(razorpay_payment_id);
    const validStatuses = ['captured', 'authorized'];
    if (!rzpPayment || !validStatuses.includes(rzpPayment.status)) {
      const failTxnId = await generateTransactionId();
      await PaymentTransaction.create({
        transactionId: failTxnId,
        reservationId: resIdUpper,
        userId: req.user.userId,
        gateway: 'RAZORPAY',
        gatewayMode: rzp.mode,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignatureVerified: true,
        paymentMethod: rzpPayment?.method || 'razorpay',
        amount: reservation.totalFare,
        transactionType: 'PAYMENT',
        status: 'FAILED',
        failureReason: `Unexpected Razorpay payment status: ${rzpPayment?.status || 'unknown'}`,
        processedAt: new Date(),
      });

      return res.status(400).json({
        success: false,
        message: `Payment not completed (status: ${rzpPayment?.status || 'unknown'}).`,
      });
    }

    const expectedPaise = Math.round(reservation.totalFare * 100);
    if (rzpPayment.order_id !== razorpay_order_id || rzpPayment.amount !== expectedPaise) {
      return res.status(400).json({
        success: false,
        message: 'Payment amount or order ID mismatch.',
      });
    }

    const txnId = await generateTransactionId();

    // 3. Confirm reservation (protected by partial unique index for vehicle overlap)
    try {
      reservation.bookingStatus = 'Confirmed';
      reservation.paymentStatus = 'Paid';
      reservation.paymentTransactionId = txnId;
      await reservation.save();
    } catch (confirmErr) {
      if (confirmErr.code === 11000) {
        // Attempt automatic Razorpay refund if vehicle was booked concurrently
        try {
          await rzp.client.payments.refund(razorpay_payment_id, {
            amount: expectedPaise,
            notes: { reason: 'Concurrent vehicle booking conflict' },
          });
        } catch (refundErr) {
          console.error('[Razorpay Refund Error]', refundErr.message);
        }
        return res.status(409).json({
          success: false,
          message:
            'Vehicle was just booked by another customer. An automatic refund has been initiated.',
        });
      }
      throw confirmErr;
    }

    const transaction = await PaymentTransaction.create({
      transactionId: txnId,
      reservationId: resIdUpper,
      userId: req.user.userId,
      gateway: 'RAZORPAY',
      gatewayMode: rzp.mode,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignatureVerified: true,
      paymentMethod: rzpPayment.method || 'razorpay',
      currency: rzpPayment.currency || 'INR',
      amount: reservation.totalFare,
      transactionType: 'PAYMENT',
      status: 'SUCCESS',
      processedAt: new Date(),
    });

    res.json({
      success: true,
      message: `Payment of ₹${reservation.totalFare.toLocaleString('en-IN')} verified! Reservation ${resIdUpper} is now Confirmed.`,
      data: {
        reservation,
        transaction,
      },
    });
  } catch (err) {
    next(err);
  }
};

const recordPaymentFailure = async (req, res, next) => {
  try {
    const { reservationId, razorpay_order_id, reason, status } = req.body;
    const resIdUpper = reservationId.toUpperCase();

    const reservation = await Reservation.findOne({ reservationId: resIdUpper });
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }
    if (req.user.userType !== 'A' && reservation.userId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const { mode } = getRazorpayCredentials();
    const txnId = await generateTransactionId();

    await PaymentTransaction.create({
      transactionId: txnId,
      reservationId: resIdUpper,
      userId: req.user.userId,
      gateway: 'RAZORPAY',
      gatewayMode: mode,
      razorpayOrderId: razorpay_order_id || null,
      amount: reservation.totalFare,
      transactionType: 'PAYMENT',
      status: status === 'CANCELLED' ? 'CANCELLED' : 'FAILED',
      failureReason: reason || 'Payment failed or cancelled by user',
      processedAt: new Date(),
    });

    if (reservation.paymentStatus !== 'Paid' && status !== 'CANCELLED') {
      reservation.paymentStatus = 'Failed';
      await reservation.save();
    }

    res.json({
      success: true,
      message: 'Payment attempt status recorded.',
    });
  } catch (err) {
    next(err);
  }
};

const processPrototypePayment = async (req, res, next) => {
  try {
    if (process.env.RAZORPAY_MODE === 'live') {
      return res.status(403).json({
        success: false,
        message: 'Prototype payment is disabled in live production mode.',
      });
    }

    const { reservationId, paymentMethod } = req.body;
    const resIdUpper = reservationId.toUpperCase();

    const reservation = await Reservation.findOne({ reservationId: resIdUpper });
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }
    if (req.user.userType !== 'A' && reservation.userId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Access denied to this reservation.' });
    }
    if (reservation.paymentStatus === 'Paid' && reservation.bookingStatus !== 'Pending Payment') {
      return res.status(400).json({
        success: false,
        message: 'This reservation has already been paid and confirmed.',
      });
    }
    if (reservation.bookingStatus === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot process payment for a cancelled reservation.',
      });
    }

    const overlap = await Reservation.findOne({
      vehicleId: reservation.vehicleId,
      journeyDateStr: reservation.journeyDateStr,
      reservationId: { $ne: reservation.reservationId },
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    });

    if (overlap) {
      return res.status(409).json({
        success: false,
        message: `Sorry, this vehicle was just booked by another customer on ${reservation.journeyDateStr}.`,
      });
    }

    const txnId = await generateTransactionId();

    try {
      reservation.bookingStatus = 'Confirmed';
      reservation.paymentStatus = 'Paid';
      reservation.paymentTransactionId = txnId;
      await reservation.save();
    } catch (confirmErr) {
      if (confirmErr.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'This vehicle was just booked by another customer on the selected date.',
        });
      }
      throw confirmErr;
    }

    const transaction = await PaymentTransaction.create({
      transactionId: txnId,
      reservationId: resIdUpper,
      userId: req.user.userId,
      gateway: 'PROTOTYPE',
      gatewayMode: 'test',
      paymentMethod: String(paymentMethod || 'UPI').toLowerCase(),
      currency: 'INR',
      amount: reservation.totalFare,
      transactionType: 'PAYMENT',
      status: 'SUCCESS',
      processedAt: new Date(),
    });

    res.json({
      success: true,
      message: `Prototype payment of ₹${reservation.totalFare.toLocaleString('en-IN')} recorded! Reservation ${resIdUpper} is now Confirmed.`,
      data: {
        reservation,
        transaction,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getMyTransactions = async (req, res, next) => {
  try {
    const txns = await PaymentTransaction.find({ userId: req.user.userId })
      .sort({ processedAt: -1 })
      .lean();
    res.json({ success: true, count: txns.length, data: txns });
  } catch (err) {
    next(err);
  }
};

const getAllTransactions = async (_req, res, next) => {
  try {
    const txns = await PaymentTransaction.find().sort({ processedAt: -1 }).lean();
    res.json({ success: true, count: txns.length, data: txns });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPaymentConfig,
  createOrder,
  verifyPayment,
  recordPaymentFailure,
  processPrototypePayment,
  getMyTransactions,
  getAllTransactions,
  createRazorpayClient,
  getRazorpayCredentials,
};
