/**
 * Password strength validator
 * Enforces production-grade password security requirements:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one digit
 * - At least one special character
 *
 * @param {string} password - Password to validate
 * @returns {Object} Validation result { isValid: boolean, message: string }
 */
const validatePassword = (password) => {
  const minLength = 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>_\-+=\[\];'/~`\\]/.test(password);

  if (!password || password.length < minLength) {
    return {
      isValid: false,
      message: `Password must be at least ${minLength} characters long`,
    };
  }

  if (!hasUppercase) {
    return {
      isValid: false,
      message: "Password must contain at least one uppercase letter (A-Z)",
    };
  }

  if (!hasLowercase) {
    return {
      isValid: false,
      message: "Password must contain at least one lowercase letter (a-z)",
    };
  }

  if (!hasNumber) {
    return {
      isValid: false,
      message: "Password must contain at least one number (0-9)",
    };
  }

  if (!hasSpecialChar) {
    return {
      isValid: false,
      message:
        'Password must contain at least one special character (!@#$%^&* etc.)',
    };
  }

  return { isValid: true, message: "Password is valid" };
};

/**
 * Generate a 6-digit numeric OTP
 * @returns {string} 6-digit OTP code
 */
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Validate MongoDB ObjectId format
 * @param {string} id - ID to validate
 * @returns {boolean} Whether the ID is a valid ObjectId
 */
const isValidObjectId = (id) => {
  const mongoose = require("mongoose");
  return mongoose.Types.ObjectId.isValid(id);
};

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} Whether the email format is valid
 */
const isValidEmail = (email) => {
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
};

/**
 * Generate available time slots for a given date
 * Standard clinic hours: 9 AM to 5 PM, 30-minute slots
 * @param {Date} date - The date to generate slots for
 * @param {Array} bookedSlots - Array of already booked slot strings
 * @returns {Array} Available time slot strings (e.g., ["09:00", "09:30", ...])
 */
const generateTimeSlots = (date, bookedSlots = []) => {
  const slots = [];
  const startHour = 9;  // 9 AM
  const endHour = 17;   // 5 PM
  const interval = 30;  // 30 minutes

  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute = 0; minute < 60; minute += interval) {
      const timeString = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
      if (!bookedSlots.includes(timeString)) {
        slots.push(timeString);
      }
    }
  }

  return slots;
};

module.exports = {
  validatePassword,
  generateOTP,
  isValidObjectId,
  isValidEmail,
  generateTimeSlots,
};
