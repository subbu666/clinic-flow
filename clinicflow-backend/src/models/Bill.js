const mongoose = require("mongoose");

const billItemSchema = new mongoose.Schema({
  label: {
    type: String,
    required: [true, "Item label is required"],
    trim: true,
  },
  amount: {
    type: Number,
    required: [true, "Item amount is required"],
    min: [0, "Amount cannot be negative"],
  },
});

const billSchema = new mongoose.Schema(
  {
    patientName: {
      type: String,
      required: [true, "Patient name is required"],
      trim: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    items: {
      type: [billItemSchema],
      required: [true, "At least one billing item is required"],
      validate: {
        validator: function (v) {
          return v.length > 0;
        },
        message: "Bill must contain at least one item",
      },
    },
    insurance: {
      type: Boolean,
      default: false,
    },
    insuranceCoverage: {
      type: Number,
      default: 0,
      min: [0, "Insurance coverage cannot be negative"],
      max: [100, "Insurance coverage cannot exceed 100%"],
    },
    total: {
      type: Number,
      required: [true, "Total amount is required"],
      min: [0, "Total cannot be negative"],
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Pre-save middleware to auto-calculate total
 * Applies insurance coverage discount if applicable
 */
billSchema.pre("save", function (next) {
  if (this.isModified("items") || this.isModified("insuranceCoverage")) {
    const subtotal = this.items.reduce((sum, item) => sum + item.amount, 0);
    if (this.insurance && this.insuranceCoverage > 0) {
      const discount = subtotal * (this.insuranceCoverage / 100);
      this.total = Math.max(0, subtotal - discount);
    } else {
      this.total = subtotal;
    }
  }
  next();
});

module.exports = mongoose.model("Bill", billSchema);
