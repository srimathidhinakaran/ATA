const mongoose = require('mongoose');

const creditCardSchema = new mongoose.Schema(
  {
    creditCardNumber: {
      type: String,
      required: true,
      unique: true,
      match: [/^\d{16}$/, 'Card number must be 16 digits'],
    },
    cardHolderName: { type: String, required: true, trim: true },
    validFrom: {
      type: String,
      required: true,
      match: [/^(0[1-9]|1[0-2])\/\d{4}$/, 'validFrom must be in MM/YYYY format'],
    },
    validTo: {
      type: String,
      required: true,
      match: [/^(0[1-9]|1[0-2])\/\d{4}$/, 'validTo must be in MM/YYYY format'],
    },
    cvv: {
      type: String,
      required: true,
      match: [/^\d{3,4}$/, 'CVV must be 3 or 4 digits'],
      select: false,
    },
    creditBalance: {
      type: Number,
      required: true,
      min: 0,
    },
    cardType: {
      type: String,
      enum: ['Visa', 'Mastercard', 'RuPay'],
      default: 'Visa',
    },
    userId: {
      type: String,
      default: null,
      uppercase: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CreditCard', creditCardSchema);
