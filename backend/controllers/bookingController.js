const Reservation = require('../models/Reservation');
const Vehicle = require('../models/Vehicle');
const Route = require('../models/Route');
const Driver = require('../models/Driver');
const UserProfile = require('../models/UserProfile');
const PaymentTransaction = require('../models/PaymentTransaction');
const Settings = require('../models/Settings');
const { createRazorpayClient, getRazorpayCredentials } = require('./paymentController');
const { generateReservationId, generateTransactionId } = require('../utils/idGenerator');
const {
  getTodayDateString,
  dateStringToUtcDate,
  isCancellableJourney,
} = require('../utils/dateUtils');

const createBooking = async (req, res, next) => {
  try {
    const { vehicleId, routeId, journeyDate, boardingPoint, dropPoint, noOfPassengers, notes } =
      req.body;

    const today = getTodayDateString();
    if (journeyDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Journey date cannot be in the past.',
      });
    }

    const journeyDateObj = dateStringToUtcDate(journeyDate);
    if (!journeyDateObj) {
      return res.status(400).json({ success: false, message: 'Invalid journey date.' });
    }

    const [vehicle, route, profile] = await Promise.all([
      Vehicle.findOne({ vehicleId: vehicleId.toUpperCase(), isDeleted: false }),
      Route.findOne({ routeId: routeId.toUpperCase(), isDeleted: false, isActive: true }),
      UserProfile.findOne({ userId: req.user.userId }),
    ]);

    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Selected vehicle not found.' });
    }
    if (vehicle.availabilityStatus !== 'Available') {
      return res.status(400).json({
        success: false,
        message: `Vehicle ${vehicle.name} is currently ${vehicle.availabilityStatus}.`,
      });
    }
    if (!route) {
      return res.status(404).json({ success: false, message: 'Selected route not found or inactive.' });
    }

    if (noOfPassengers > vehicle.seatingCapacity) {
      return res.status(400).json({
        success: false,
        message: `Passenger count (${noOfPassengers}) exceeds ${vehicle.name} seating capacity (${vehicle.seatingCapacity}).`,
      });
    }

    // Check overlapping confirmed/active bookings for this vehicle on the same journey date
    const existingOverlap = await Reservation.findOne({
      vehicleId: vehicle.vehicleId,
      journeyDateStr: journeyDate,
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    });

    if (existingOverlap) {
      return res.status(409).json({
        success: false,
        message: `${vehicle.name} is already booked on ${journeyDate}. Please pick another vehicle or date.`,
      });
    }

    // Idempotency guard: prevent duplicate Pending Payment bookings from double-clicks
    const existingPending = await Reservation.findOne({
      userId: req.user.userId,
      vehicleId: vehicle.vehicleId,
      routeId: route.routeId,
      journeyDateStr: journeyDate,
      bookingStatus: 'Pending Payment',
      createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
    });

    if (existingPending) {
      return res.status(200).json({
        success: true,
        message: `Resuming your pending reservation ${existingPending.reservationId}. Complete payment to confirm.`,
        data: existingPending,
      });
    }

    // Business rule: Total Fare = Distance * Fare Per Kilometre (server-side authoritative)
    const totalFare = Math.round(route.distance * vehicle.farePerKm * 100) / 100;
    const reservationId = await generateReservationId();

    const reservation = await Reservation.create({
      reservationId,
      userId: req.user.userId,
      vehicleId: vehicle.vehicleId,
      routeId: route.routeId,
      driverId: null,
      bookingDate: new Date(),
      journeyDate: journeyDateObj,
      journeyDateStr: journeyDate,
      boardingPoint,
      dropPoint,
      noOfPassengers,
      farePerKmSnapshot: vehicle.farePerKm,
      distanceSnapshot: route.distance,
      totalFare,
      bookingStatus: 'Pending Payment',
      paymentStatus: 'Pending',
      vehicleSnapshot: {
        name: vehicle.name,
        type: vehicle.type,
        category: vehicle.category,
        registrationNumber: vehicle.registrationNumber,
        seatingCapacity: vehicle.seatingCapacity,
        farePerKm: vehicle.farePerKm,
      },
      routeSnapshot: {
        source: route.source,
        destination: route.destination,
        distance: route.distance,
        travelDuration: route.travelDuration,
      },
      customerSnapshot: {
        name: profile ? `${profile.firstName} ${profile.lastName}`.trim() : req.user.userId,
        mobileNo: profile?.mobileNo || '',
        emailId: profile?.emailId || '',
      },
      notes: notes || '',
    });

    res.status(201).json({
      success: true,
      message: `Booking ${reservationId} created. Complete payment to confirm your reservation.`,
      data: reservation,
    });
  } catch (err) {
    next(err);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { userId: req.user.userId };
    if (status && status !== 'All') {
      filter.bookingStatus = status;
    }
    const bookings = await Reservation.find(filter).sort({ createdAt: -1 }).lean();
    const enriched = bookings.map((b) => ({
      ...b,
      canCancel:
        ['Pending Payment', 'Confirmed', 'Driver Allotted'].includes(b.bookingStatus) &&
        isCancellableJourney(b.journeyDateStr),
    }));
    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) {
    next(err);
  }
};

const getAllBookings = async (req, res, next) => {
  try {
    const { journeyDate, routeId, source, destination, status, search } = req.query;
    const filter = {};
    if (journeyDate) filter.journeyDateStr = journeyDate;
    if (routeId) filter.routeId = routeId.toUpperCase();
    if (source) filter['routeSnapshot.source'] = new RegExp(`^${source.trim()}$`, 'i');
    if (destination) filter['routeSnapshot.destination'] = new RegExp(`^${destination.trim()}$`, 'i');
    if (status && status !== 'All') filter.bookingStatus = status;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { reservationId: regex },
        { userId: regex },
        { vehicleId: regex },
        { driverId: regex },
        { 'customerSnapshot.name': regex },
        { 'vehicleSnapshot.name': regex },
        { 'routeSnapshot.source': regex },
        { 'routeSnapshot.destination': regex },
      ];
    }

    const bookings = await Reservation.find(filter).sort({ createdAt: -1 }).lean();
    const enriched = bookings.map((b) => ({
      ...b,
      canCancel:
        ['Pending Payment', 'Confirmed', 'Driver Allotted'].includes(b.bookingStatus) &&
        b.bookingStatus !== 'Completed',
    }));

    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) {
    next(err);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    const reservationId = req.params.id.toUpperCase();
    const booking = await Reservation.findOne({ reservationId }).lean();
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    if (req.user.userType !== 'A' && booking.userId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Access denied to this reservation.' });
    }

    const transactions = await PaymentTransaction.find({ reservationId })
      .sort({ processedAt: -1 })
      .lean();

    res.json({
      success: true,
      data: {
        ...booking,
        canCancel:
          ['Pending Payment', 'Confirmed', 'Driver Allotted'].includes(booking.bookingStatus) &&
          (req.user.userType === 'A' || isCancellableJourney(booking.journeyDateStr)),
        transactions,
      },
    });
  } catch (err) {
    next(err);
  }
};

const allotDriver = async (req, res, next) => {
  try {
    const reservationId = req.params.id.toUpperCase();
    const { driverId } = req.body;

    const reservation = await Reservation.findOne({ reservationId });
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    if (!['Confirmed', 'Driver Allotted'].includes(reservation.bookingStatus)) {
      return res.status(400).json({
        success: false,
        message: `Driver can only be allotted to confirmed bookings. Current status: ${reservation.bookingStatus}.`,
      });
    }

    const driver = await Driver.findOne({ driverId: driverId.toUpperCase(), isDeleted: false });
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }
    if (driver.availabilityStatus !== 'Available') {
      return res.status(400).json({
        success: false,
        message: `Driver ${driver.name} is currently ${driver.availabilityStatus}.`,
      });
    }

    // Check overlapping driver assignment on the same journey date
    const conflict = await Reservation.findOne({
      driverId: driver.driverId,
      journeyDateStr: reservation.journeyDateStr,
      reservationId: { $ne: reservation.reservationId },
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `Driver ${driver.name} is already assigned to reservation ${conflict.reservationId} on ${reservation.journeyDateStr}.`,
      });
    }

    reservation.driverId = driver.driverId;
    reservation.driverSnapshot = {
      name: driver.name,
      mobileNo: driver.mobileNo,
      licenseNumber: driver.licenseNumber,
    };
    reservation.bookingStatus = 'Driver Allotted';
    await reservation.save();

    res.json({
      success: true,
      message: `Driver ${driver.name} (${driver.driverId}) allotted to reservation ${reservationId}.`,
      data: reservation,
    });
  } catch (err) {
    next(err);
  }
};

const completeBooking = async (req, res, next) => {
  try {
    const reservationId = req.params.id.toUpperCase();
    const reservation = await Reservation.findOne({ reservationId });
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }
    if (!['Confirmed', 'Driver Allotted'].includes(reservation.bookingStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot complete a booking with status "${reservation.bookingStatus}".`,
      });
    }

    reservation.bookingStatus = 'Completed';
    await reservation.save();

    res.json({
      success: true,
      message: `Reservation ${reservationId} marked as completed.`,
      data: reservation,
    });
  } catch (err) {
    next(err);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const reservationId = req.params.id.toUpperCase();
    const { reason } = req.body || {};

    const reservation = await Reservation.findOne({ reservationId });
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    const isAdmin = req.user.userType === 'A';
    if (!isAdmin && reservation.userId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    if (reservation.bookingStatus === 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Booking is already cancelled.' });
    }
    if (reservation.bookingStatus === 'Completed') {
      return res.status(400).json({ success: false, message: 'Completed journeys cannot be cancelled.' });
    }

    // Business rule: Customers cannot cancel bookings once the journey date begins
    if (!isAdmin && !isCancellableJourney(reservation.journeyDateStr)) {
      return res.status(400).json({
        success: false,
        message: 'Cancellation not permitted. Bookings cannot be cancelled on or after the journey date begins.',
      });
    }

    let refundAmount = 0;
    let refundTxnId = null;

    if (reservation.paymentStatus === 'Paid') {
      const settings = await Settings.findOne({ key: 'fare_config' });
      const refundPct = settings?.cancellationRefundPercent ?? 100;
      refundAmount = Math.round(reservation.totalFare * (refundPct / 100) * 100) / 100;

      const originalPayment = await PaymentTransaction.findOne({
        reservationId,
        transactionType: 'PAYMENT',
        status: 'SUCCESS',
      }).lean();

      let razorpayRefundId = null;
      if (originalPayment?.razorpayPaymentId && refundAmount > 0) {
        const rzp = createRazorpayClient();
        if (rzp) {
          try {
            const refundRes = await rzp.client.payments.refund(originalPayment.razorpayPaymentId, {
              amount: Math.round(refundAmount * 100),
              notes: { reservationId, cancelledBy: req.user.userId },
            });
            razorpayRefundId = refundRes.id;
          } catch (rzpErr) {
            console.error('[Razorpay Refund Failed]', rzpErr.message);
            return res.status(502).json({
              success: false,
              message: `Cancellation halted: Razorpay refund failed (${rzpErr.message}).`,
            });
          }
        }
      }

      const { mode } = getRazorpayCredentials();
      refundTxnId = await generateTransactionId();
      await PaymentTransaction.create({
        transactionId: refundTxnId,
        reservationId,
        userId: reservation.userId,
        gateway: 'RAZORPAY',
        gatewayMode: originalPayment?.gatewayMode || mode,
        razorpayOrderId: originalPayment?.razorpayOrderId || null,
        razorpayPaymentId: originalPayment?.razorpayPaymentId || null,
        razorpayRefundId,
        paymentMethod: originalPayment?.paymentMethod || 'razorpay',
        currency: 'INR',
        amount: refundAmount,
        transactionType: 'REFUND',
        status: 'SUCCESS',
        processedAt: new Date(),
      });

      reservation.paymentStatus = 'Refunded';
      reservation.refundTransactionId = refundTxnId;
      reservation.refundAmount = refundAmount;
    }

    // Release vehicle & driver slot
    reservation.driverId = null;
    reservation.bookingStatus = 'Cancelled';
    reservation.cancelledAt = new Date();
    reservation.cancelledBy = req.user.userId;
    reservation.cancellationReason = reason || (isAdmin ? 'Cancelled by Administrator' : 'Cancelled by Customer');
    await reservation.save();

    res.json({
      success: true,
      message:
        refundAmount > 0
          ? `Booking ${reservationId} cancelled. Vehicle & driver released. Refund of ₹${refundAmount.toLocaleString('en-IN')} processed.`
          : `Booking ${reservationId} cancelled. Vehicle released.`,
      data: reservation,
    });
  } catch (err) {
    next(err);
  }
};

const getTicketDetails = async (req, res, next) => {
  try {
    const reservationId = req.params.id.toUpperCase();
    const booking = await Reservation.findOne({ reservationId }).lean();
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }
    if (req.user.userType !== 'A' && booking.userId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    if (!['Confirmed', 'Driver Allotted', 'Completed'].includes(booking.bookingStatus)) {
      return res.status(400).json({
        success: false,
        message: 'E-ticket is available only for confirmed, driver-allotted, or completed bookings.',
      });
    }

    const [settings, paymentTxn] = await Promise.all([
      Settings.findOne({ key: 'fare_config' }).lean(),
      PaymentTransaction.findOne({
        reservationId,
        transactionType: 'PAYMENT',
        status: 'SUCCESS',
      }).lean(),
    ]);

    res.json({
      success: true,
      data: {
        reservation: booking,
        payment: paymentTxn || null,
        agency: {
          companyName: settings?.companyName || 'XYZ Travels Ltd.',
          supportEmail: settings?.supportEmail || 'support@xyztravels.com',
          supportPhone: settings?.supportPhone || '+91 44 2815 4400',
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getAllBookings,
  getBookingById,
  allotDriver,
  completeBooking,
  cancelBooking,
  getTicketDetails,
};
