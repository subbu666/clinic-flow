const mongoose = require("mongoose");

const APPOINTMENT_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  COMPLETED: "COMPLETED",
  NO_SHOW: "NO_SHOW",
  REJECTED: "REJECTED",
};

const appointmentSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Doctor ID is required"],
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Patient ID is required"],
      index: true,
    },
    doctorName: {
      type: String,
      required: [true, "Doctor name is required"],
      trim: true,
    },
    patientName: {
      type: String,
      required: [true, "Patient name is required"],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, "Appointment date is required"],
      index: true,
    },
    slot: {
      type: String,
      required: [true, "Time slot is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(APPOINTMENT_STATUS),
      default: APPOINTMENT_STATUS.PENDING,
    },
    reason: {
      type: String,
      required: [true, "Reason for appointment is required"],
      trim: true,
      maxlength: [500, "Reason cannot exceed 500 characters"],
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Compound index to prevent double-booking
 * A doctor cannot have two appointments at the same date and slot
 */
appointmentSchema.index({ doctorId: 1, date: 1, slot: 1 }, { unique: true });

module.exports = mongoose.model("Appointment", appointmentSchema);
