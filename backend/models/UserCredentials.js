const mongoose = require('mongoose');

const userCredentialsSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 10,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    userType: {
      type: String,
      enum: ['A', 'C'],
      required: true,
      default: 'C',
    },
    loginStatus: {
      type: Number,
      enum: [0, 1],
      default: 0,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('UserCredentials', userCredentialsSchema);
