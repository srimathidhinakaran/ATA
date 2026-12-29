const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    reservationId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    userId: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    vehicleId: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    routeId: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    driverId: {
      type: String,
      default: null,
      uppercase: true,
      trim: true,
    },
    bookingDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    journeyDate: {
      type: Date,
      required: true,
      index: true,
    },
    journeyDateStr: {
      type: String,
      required: true,
      index: true,
    },
    boardingPoint: { type: String, required: true, trim: true, maxlength: 100 },
    dropPoint: { type: String, required: true, trim: true, maxlength: 100 },
    noOfPassengers: { type: Number, required: true, min: 1 },
    farePerKmSnapshot: { type: Number, required: true },
    distanceSnapshot: { type: Number, required: true },
    totalFare: { type: Number, required: true },
    bookingStatus: {
      type: String,
      enum: ['Pending Payment', 'Confirmed', 'Driver Allotted', 'Completed', 'Cancelled'],
      default: 'Pending Payment',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Failed', 'Refunded'],
      default: 'Pending',
    },
    paymentTransactionId: { type: String, default: null },
    refundTransactionId: { type: String, default: null },
    vehicleSnapshot: {
      name: { type: String },
      type: { type: String },
      category: { type: String },
      registrationNumber: { type: String },
      seatingCapacity: { type: Number },
      farePerKm: { type: Number },
    },
    routeSnapshot: {
      source: String,
      destination: String,
      distance: Number,
      travelDuration: Number,
    },
    driverSnapshot: {
      name: String,
      mobileNo: String,
      licenseNumber: String,
    },
    customerSnapshot: {
      name: String,
      mobileNo: String,
      emailId: String,
    },
    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: String, default: null },
    cancellationReason: { type: String, default: '' },
    refundAmount: { type: Number, default: 0 },
    notes: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true }
);

// Prevent overlapping confirmed/active bookings for the same vehicle on the same journey date
reservationSchema.index(
  { vehicleId: 1, journeyDateStr: 1 },
  {
    unique: true,
    partialFilterExpression: {
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    },
    name: 'uniq_vehicle_journey_date',
  }
);

// Prevent overlapping active assignments for the same driver on the same journey date
reservationSchema.index(
  { driverId: 1, journeyDateStr: 1 },
  {
    unique: true,
    partialFilterExpression: {
      driverId: { $type: 'string' },
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    },
    name: 'uniq_driver_journey_date',
  }
);

module.exports = mongoose.model('Reservation', reservationSchema);
