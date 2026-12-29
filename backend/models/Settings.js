const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'fare_config',
    },
    acFarePerKm: {
      type: Number,
      required: true,
      default: 18,
      min: 1,
    },
    nonAcFarePerKm: {
      type: Number,
      required: true,
      default: 12,
      min: 1,
    },
    cancellationRefundPercent: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    companyName: {
      type: String,
      default: 'XYZ Travels Ltd.',
    },
    supportEmail: {
      type: String,
      default: 'support@xyztravels.com',
    },
    supportPhone: {
      type: String,
      default: '+91 44 2815 4400',
    },
    updatedBy: {
      type: String,
      default: 'SYSTEM',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
