const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
  },
  phoneNumber: {
    type: String,
    required: true,
    unique: true,
  },
  language: {
    type: String,
    default: 'en',
  },
  telegram_id: {
    type: String,
    unique: true,
  },
  display_name: {
    type: String,
  },
  registration_step: {
    type: String,
    default: 'language_select',
  },
  location: {
    type: String,
  },
  discoverySource: {
    type: String,
  },
  personalDetails: {
    type: Object,
  },
  referralCode: {
    type: String,
    unique: true,
  },
  referredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  referredByCode: {
    type: String,
  },
  purchaseHistory: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Purchase',
    },
  ],
  tags: {
    type: [String],
  },
  miCoins: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('User', userSchema);
