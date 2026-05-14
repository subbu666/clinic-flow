const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, "Email is required"],
    lowercase: true,
    trim: true,
    index: true,
  },
  otp: {
    type: String,
    required: [true, "OTP is required"],
  },
  expiresAt: {
    type: Date,
    required: [true, "Expiry date is required"],
    default: function () {
      return new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now
    },
  },
});

/**
 * TTL index: auto-delete expired OTP documents
 */
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("OTP", otpSchema);
