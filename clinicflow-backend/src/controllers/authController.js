const User = require("../models/User");
const OTP = require("../models/OTP");
const { validatePassword, generateOTP, isValidEmail } = require("../utils/validators");
const {
  generateAccessToken,
  generateResetToken,
  verifyAccessToken,
} = require("../utils/generateToken");
const { sendOTP, sendResetLink } = require("../services/emailService");
const { AppError } = require("../middlewares/errorMiddleware");

/**
 * @desc   Register a new user (Patient or Doctor)
 * @route  POST /api/auth/signup
 * @access Public
 *
 * Flow:
 * 1. Validate input data
 * 2. Check if email already exists
 * 3. Validate password strength
 * 4. Create user with isVerified: false
 * 5. Generate OTP and save to DB
 * 6. Send OTP via Brevo email
 */
const signup = async (req, res, next) => {
  try {
    const { name, email, password, role, clinics } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required",
      });
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    // Validate password strength
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.isValid) {
      return res.status(400).json({
        success: false,
        message: passwordCheck.message,
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // Create user (password will be hashed by pre-save middleware)
    const userData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      isVerified: false,
    };

    if (role) userData.role = role;
    if (clinics && Array.isArray(clinics)) userData.clinics = clinics;

    const user = await User.create(userData);

    // Generate 6-digit OTP
    const otpCode = generateOTP();

    // Delete any existing OTP for this email
    await OTP.deleteMany({ email: email.toLowerCase() });

    // Save new OTP to database with 5-minute expiry
    await OTP.create({
      email: email.toLowerCase(),
      otp: otpCode,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    // Send OTP via Brevo email
    try {
      await sendOTP(email.toLowerCase(), otpCode);
    } catch (emailError) {
      // If email fails, still return success but inform the user
      console.error("Failed to send OTP email:", emailError.message);
      return res.status(201).json({
        success: true,
        message: "Account created but we couldn't send the verification email. Please use resend OTP.",
        email: email.toLowerCase(),
        otpDebug: process.env.NODE_ENV === "development" ? otpCode : undefined,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Account created successfully. Please check your email for the verification code.",
      email: user.email,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Verify OTP and activate account
 * @route  POST /api/auth/verify-otp
 * @access Public
 *
 * Flow:
 * 1. Find OTP record matching email and code
 * 2. Check if OTP has expired
 * 3. Mark user as verified
 * 4. Delete the OTP record
 */
const verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    // Find OTP record
    const otpRecord = await OTP.findOne({
      email: email.toLowerCase(),
      otp: otp.toString(),
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP. Please check and try again.",
      });
    }

    // Check if OTP has expired
    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    // Mark user as verified
    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      { isVerified: true },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Delete the used OTP record
    await OTP.deleteOne({ _id: otpRecord._id });

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now log in.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Resend OTP to user's email
 * @route  POST /api/auth/resend-otp
 * @access Public
 *
 * Flow:
 * 1. Check if user exists and is not already verified
 * 2. Delete any existing OTP
 * 3. Generate new OTP
 * 4. Send via email
 */
const resendOTP = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email.",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "This account is already verified. Please log in.",
      });
    }

    // Delete any existing OTP for this email
    await OTP.deleteMany({ email: email.toLowerCase() });

    // Generate new OTP
    const otpCode = generateOTP();

    // Save new OTP
    await OTP.create({
      email: email.toLowerCase(),
      otp: otpCode,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    // Send OTP via email
    try {
      await sendOTP(email.toLowerCase(), otpCode);
    } catch (emailError) {
      console.error("Failed to resend OTP email:", emailError.message);
      return res.status(500).json({
        success: false,
        message: "Failed to send verification email. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "A new verification code has been sent to your email.",
      email: email.toLowerCase(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Login user and return JWT token
 * @route  POST /api/auth/login
 * @access Public
 *
 * Flow:
 * 1. Validate credentials
 * 2. Check if user exists
 * 3. Verify password
 * 4. Check if account is verified
 * 5. Generate and return JWT token
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // Find user and include password for comparison
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Check if account is verified
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Account not verified. Please verify your email first.",
        needsVerification: true,
        email: user.email,
      });
    }

    // Generate JWT token
    const token = generateAccessToken({
      id: user._id,
      email: user.email,
      role: user.role,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        clinics: user.clinics,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Send password reset link
 * @route  POST /api/auth/forgot-password
 * @access Public
 *
 * Flow:
 * 1. Find user by email
 * 2. Generate reset token
 * 3. Send reset link via email
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    // Return success even if user not found (security best practice)
    if (!user) {
      return res.status(200).json({
        success: true,
        message:
          "If an account exists with this email, a password reset link has been sent.",
      });
    }

    // Generate reset token
    const resetToken = generateResetToken(user._id);

    // Build reset link
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetLink = `${clientUrl}/reset-password?token=${resetToken}`;

    // Send reset link via email
    try {
      await sendResetLink(email.toLowerCase(), resetLink);
    } catch (emailError) {
      console.error("Failed to send reset email:", emailError.message);
      return res.status(500).json({
        success: false,
        message: "Failed to send password reset email. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "If an account exists with this email, a password reset link has been sent.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Reset password using token
 * @route  POST /api/auth/reset-password
 * @access Public
 *
 * Flow:
 * 1. Verify reset token
 * 2. Validate new password strength
 * 3. Hash and update password
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required",
      });
    }

    // Validate new password strength
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.isValid) {
      return res.status(400).json({
        success: false,
        message: passwordCheck.message,
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(400).json({
          success: false,
          message: "Reset link has expired. Please request a new one.",
        });
      }
      return res.status(400).json({
        success: false,
        message: "Invalid reset token.",
      });
    }

    // Find user
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found. The reset link may be invalid.",
      });
    }

    // Update password (will be hashed by pre-save middleware)
    user.password = password;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successful. You can now log in with your new password.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get current authenticated user info
 * @route  GET /api/auth/me
 * @access Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        clinics: user.clinics,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  signup,
  verifyOTP,
  resendOTP,
  login,
  forgotPassword,
  resetPassword,
  getMe,
};
