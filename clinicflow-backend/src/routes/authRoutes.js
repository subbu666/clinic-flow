const express = require("express");
const router = express.Router();
const {
  signup,
  verifyOTP,
  resendOTP,
  login,
  forgotPassword,
  resetPassword,
  getMe,
} = require("../controllers/authController");
const authMiddleware = require("../middlewares/authMiddleware");

/**
 * Authentication Routes
 * Base path: /api/auth
 *
 * Public routes:
 *   POST /signup        - Register new account
 *   POST /verify-otp    - Verify email with OTP
 *   POST /resend-otp    - Resend verification OTP
 *   POST /login         - Login and receive JWT
 *   POST /forgot-password - Request password reset
 *   POST /reset-password  - Reset password with token
 *
 * Protected routes:
 *   GET  /me            - Get current user info
 */

router.post("/signup", signup);
router.post("/verify-otp", verifyOTP);
router.post("/resend-otp", resendOTP);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Protected routes
router.get("/me", authMiddleware, getMe);

module.exports = router;
