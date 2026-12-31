const mongoose = require('mongoose');

const paymentTransactionSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    reservationId: {
      type: String,
      required: true,
      uppercase: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      uppercase: true,
      index: true,
    },
    gateway: {
      type: String,
      enum: ['RAZORPAY', 'PROTOTYPE'],
      default: 'RAZORPAY',
    },
    gatewayMode: {
      type: String,
      enum: ['test', 'live'],
      default: 'test',
    },
    razorpayOrderId: {
      type: String,
      default: null,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      default: null,
      index: true,
    },
    razorpayRefundId: {
      type: String,
      default: null,
    },
    razorpaySignatureVerified: {
      type: Boolean,
      default: false,
    },
    paymentMethod: {
      type: String,
      default: 'razorpay',
    },
    currency: {
      type: String,
      default: 'INR',
    },
    amount: {
      type: Number,
      required: true,
    },
    transactionType: {
      type: String,
      enum: ['PAYMENT', 'REFUND'],
      required: true,
      default: 'PAYMENT',
    },
    status: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILED', 'CANCELLED'],
      required: true,
    },
    failureReason: {
      type: String,
      default: '',
    },
    processedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PaymentTransaction', paymentTransactionSchema);
