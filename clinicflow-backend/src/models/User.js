// ─────────────────────────────────────────────────────────────────────────────
// FILE 1: models/User.js  (replace your existing file)
// Adds specialty, city, experience, fee, rating fields for DOCTOR role
// ─────────────────────────────────────────────────────────────────────────────

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const ROLES = require("../constants/roles");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email address",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters long"],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: [ROLES.PATIENT, ROLES.DOCTOR],
        message: "Role must be either PATIENT or DOCTOR",
      },
      default: ROLES.PATIENT,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    clinics: {
      type: [String],
      default: [],
    },

    // ── Doctor-profile fields (only meaningful when role === "DOCTOR") ──────
    specialty: {
      type: String,
      trim: true,
      default: null,
    },
    city: {
      type: String,
      trim: true,
      default: null,
    },
    experience: {
      // years of experience
      type: Number,
      min: 0,
      default: null,
    },
    fee: {
      // consultation fee in ₹
      type: Number,
      min: 0,
      default: null,
    },
    rating: {
      // average rating 0-5
      type: Number,
      min: 0,
      max: 5,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ email: 1 });
// Indexes for doctor search filters
userSchema.index({ role: 1, specialty: 1 });
userSchema.index({ role: 1, city: 1 });

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

module.exports = mongoose.model("User", userSchema);
