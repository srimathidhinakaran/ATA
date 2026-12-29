const CreditCard = require('../models/CreditCard');
const Reservation = require('../models/Reservation');
const PaymentTransaction = require('../models/PaymentTransaction');
const { generateTransactionId } = require('../utils/idGenerator');
const { isCardWithinValidity, maskCardNumber } = require('../utils/dateUtils');

const getDemoCards = async (req, res, next) => {
  try {
    // Provide non-sensitive masked summary + card number list of seeded active test cards for simulated gateway
    const cards = await CreditCard.find({ isActive: true })
      .sort({ creditBalance: -1 })
      .limit(10)
      .lean();

    const safeCards = cards.map((c) => ({
      creditCardNumber: c.creditCardNumber,
      maskedCardNumber: maskCardNumber(c.creditCardNumber),
      cardHolderName: c.cardHolderName,
      validFrom: c.validFrom,
      validTo: c.validTo,
      cardType: c.cardType,
      creditBalance: c.creditBalance,
    }));

    res.json({ success: true, count: safeCards.length, data: safeCards });
  } catch (err) {
    next(err);
  }
};

const processPayment = async (req, res, next) => {
  try {
    const { reservationId, creditCardNumber, validFrom, validTo, cvv } = req.body;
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

    // Re-check vehicle availability before charging card
    const overlap = await Reservation.findOne({
      vehicleId: reservation.vehicleId,
      journeyDateStr: reservation.journeyDateStr,
      reservationId: { $ne: reservation.reservationId },
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    });

    if (overlap) {
      return res.status(409).json({
        success: false,
        message: `Sorry, this vehicle was just booked by another customer on ${reservation.journeyDateStr}. No amount was deducted.`,
      });
    }

    const card = await CreditCard.findOne({ creditCardNumber, isActive: true }).select('+cvv');
    const masked = maskCardNumber(creditCardNumber);

    const recordFailure = async (reason, holder = 'Unknown', cardType = 'Visa') => {
      const txnId = await generateTransactionId();
      await PaymentTransaction.create({
        transactionId: txnId,
        reservationId: resIdUpper,
        userId: req.user.userId,
        maskedCardNumber: masked,
        cardHolderName: holder,
        cardType,
        amount: reservation.totalFare,
        transactionType: 'PAYMENT',
        status: 'FAILED',
        failureReason: reason,
        processedAt: new Date(),
      });
      return txnId;
    };

    if (!card) {
      await recordFailure('Card not found or inactive');
      return res.status(400).json({
        success: false,
        message: 'Invalid card number. Please check the details or select one of the registered test cards.',
      });
    }

    if (card.validFrom !== validFrom || card.validTo !== validTo) {
      await recordFailure('Invalid validity period', card.cardHolderName, card.cardType);
      return res.status(400).json({
        success: false,
        message: 'Card validity dates (Valid From / Valid To) do not match.',
      });
    }

    if (card.cvv !== cvv) {
      await recordFailure('Invalid CVV', card.cardHolderName, card.cardType);
      return res.status(400).json({
        success: false,
        message: 'Invalid CVV security code.',
      });
    }

    if (!isCardWithinValidity(validFrom, validTo)) {
      await recordFailure('Card expired or not yet valid', card.cardHolderName, card.cardType);
      return res.status(400).json({
        success: false,
        message: 'This credit card is expired or not yet valid.',
      });
    }

    // Atomic conditional deduction prevents race-condition overdraft
    const updatedCard = await CreditCard.findOneAndUpdate(
      {
        creditCardNumber,
        isActive: true,
        creditBalance: { $gte: reservation.totalFare },
      },
      { $inc: { creditBalance: -reservation.totalFare } },
      { new: true }
    );

    if (!updatedCard) {
      await recordFailure('Insufficient balance', card.cardHolderName, card.cardType);
      return res.status(400).json({
        success: false,
        message: `Insufficient card balance (Available: ₹${card.creditBalance.toLocaleString('en-IN')}, Required: ₹${reservation.totalFare.toLocaleString('en-IN')}).`,
      });
    }

    const txnId = await generateTransactionId();

    // Confirm reservation (protected by partial unique index for vehicle overlap)
    try {
      reservation.bookingStatus = 'Confirmed';
      reservation.paymentStatus = 'Paid';
      reservation.paymentTransactionId = txnId;
      await reservation.save();
    } catch (confirmErr) {
      // Roll back credit deduction if vehicle was booked concurrently!
      await CreditCard.findOneAndUpdate(
        { creditCardNumber },
        { $inc: { creditBalance: reservation.totalFare } }
      );
      if (confirmErr.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'Vehicle was just booked by another customer. Payment has been rolled back.',
        });
      }
      throw confirmErr;
    }

    const transaction = await PaymentTransaction.create({
      transactionId: txnId,
      reservationId: resIdUpper,
      userId: req.user.userId,
      cardNumberFull: creditCardNumber,
      maskedCardNumber: masked,
      cardHolderName: card.cardHolderName,
      cardType: card.cardType,
      amount: reservation.totalFare,
      transactionType: 'PAYMENT',
      status: 'SUCCESS',
      processedAt: new Date(),
    });

    res.json({
      success: true,
      message: `Payment of ₹${reservation.totalFare.toLocaleString('en-IN')} successful! Reservation ${resIdUpper} is now Confirmed.`,
      data: {
        reservation,
        transaction: {
          transactionId: transaction.transactionId,
          reservationId: transaction.reservationId,
          maskedCardNumber: transaction.maskedCardNumber,
          cardType: transaction.cardType,
          amount: transaction.amount,
          status: transaction.status,
          processedAt: transaction.processedAt,
        },
        remainingBalance: updatedCard.creditBalance,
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
  getDemoCards,
  processPayment,
  getMyTransactions,
  getAllTransactions,
};
