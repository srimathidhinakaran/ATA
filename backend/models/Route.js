const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema(
  {
    routeId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    source: { type: String, required: true, trim: true, maxlength: 40 },
    destination: { type: String, required: true, trim: true, maxlength: 40 },
    distance: { type: Number, required: true, min: 1, max: 10000 },
    travelDuration: { type: Number, required: true, min: 0.5, max: 200 },
    description: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

routeSchema.index({ source: 1, destination: 1 });

module.exports = mongoose.model('Route', routeSchema);
