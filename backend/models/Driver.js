const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema(
  {
    driverId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    street: { type: String, required: true, trim: true, maxlength: 80 },
    location: { type: String, required: true, trim: true, maxlength: 40 },
    city: { type: String, required: true, trim: true, maxlength: 40 },
    state: { type: String, required: true, trim: true, maxlength: 40 },
    pincode: {
      type: String,
      required: true,
      match: [/^\d{6}$/, 'Pincode must be exactly 6 digits'],
    },
    mobileNo: {
      type: String,
      required: true,
      match: [/^\d{10}$/, 'Mobile number must be exactly 10 digits'],
    },
    licenseNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    experienceYears: {
      type: Number,
      default: 3,
      min: 0,
      max: 50,
    },
    availabilityStatus: {
      type: String,
      enum: ['Available', 'On Leave', 'Unavailable'],
      default: 'Available',
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Driver', driverSchema);
