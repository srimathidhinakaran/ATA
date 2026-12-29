const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    vehicleId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    type: {
      type: String,
      enum: ['AC', 'Non-AC'],
      required: true,
    },
    category: {
      type: String,
      enum: ['Hatchback', 'Sedan', 'SUV', 'MPV', 'Traveller'],
      default: 'Sedan',
    },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    seatingCapacity: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
    },
    farePerKm: {
      type: Number,
      required: true,
      min: 1,
    },
    availabilityStatus: {
      type: String,
      enum: ['Available', 'Maintenance', 'Unavailable'],
      default: 'Available',
    },
    fuelType: {
      type: String,
      enum: ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'],
      default: 'Diesel',
    },
    modelYear: {
      type: Number,
      default: 2024,
    },
    features: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
