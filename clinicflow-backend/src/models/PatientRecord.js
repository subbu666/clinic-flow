const mongoose = require("mongoose");

const historyEntrySchema = new mongoose.Schema({
  date: {
    type: Date,
    required: [true, "Record date is required"],
    default: Date.now,
  },
  diagnosis: {
    type: String,
    required: [true, "Diagnosis is required"],
    trim: true,
  },
  treatment: {
    type: String,
    required: [true, "Treatment is required"],
    trim: true,
  },
  notes: {
    type: String,
    trim: true,
  },
  doctorName: {
    type: String,
    trim: true,
  },
});

const patientRecordSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Patient ID is required"],
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Patient name is required"],
      trim: true,
    },
    age: {
      type: Number,
      required: [true, "Age is required"],
      min: [0, "Age cannot be negative"],
      max: [150, "Age cannot exceed 150"],
    },
    gender: {
      type: String,
      required: [true, "Gender is required"],
      enum: {
        values: ["Male", "Female", "Other", "Prefer not to say"],
        message: "Please select a valid gender option",
      },
    },
    history: {
      type: [historyEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("PatientRecord", patientRecordSchema);
