const jwt = require("jsonwebtoken");

/**
 * Generate JWT access token
 * Short-lived token for authenticated API requests
 * @param {Object} payload - Data to encode in the token (user id, role)
 * @returns {string} Signed JWT access token
 */
const generateAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: "15m", // 15 minutes
  });
};

/**
 * Generate JWT refresh token
 * Long-lived token for obtaining new access tokens
 * @param {Object} payload - Data to encode in the token (user id)
 * @returns {string} Signed JWT refresh token
 */
const generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: "7d", // 7 days
  });
};

/**
 * Generate a password reset token
 * Short-lived token sent via email for password reset
 * @param {string} userId - MongoDB user ID
 * @returns {string} Signed JWT reset token
 */
const generateResetToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "15m", // 15 minutes
  });
};

/**
 * Verify an access token
 * @param {string} token - JWT token to verify
 * @returns {Object} Decoded token payload
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * Verify a refresh token
 * @param {string} token - JWT refresh token to verify
 * @returns {Object} Decoded refresh token payload
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateResetToken,
  verifyAccessToken,
  verifyRefreshToken,
};
