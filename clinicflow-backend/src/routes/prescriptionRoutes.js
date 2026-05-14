const express = require("express");
const router = express.Router();
const {
  createPrescription,
  getPrescriptions,
  getPrescriptionById,
  getAISuggestions,
} = require("../controllers/prescriptionController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const ROLES = require("../constants/roles");

/**
 * Prescription Routes
 * Base path: /api
 *
 * Doctor-only:
 *   POST  /prescriptions         - Create prescription (with optional AI)
 *   POST  /prescriptions/ai-suggest - Get AI medicine suggestions
 *
 * All authenticated users:
 *   GET   /prescriptions         - List prescriptions
 *   GET   /prescriptions/:id     - Get single prescription
 */

// AI suggestions (doctor only)
router.post(
  "/prescriptions/ai-suggest",
  authMiddleware,
  roleMiddleware(ROLES.DOCTOR),
  getAISuggestions
);

// Create prescription (doctor only)
router.post(
  "/prescriptions",
  authMiddleware,
  roleMiddleware(ROLES.DOCTOR),
  createPrescription
);

// List prescriptions (role-based filtering in controller)
router.get("/prescriptions", authMiddleware, getPrescriptions);

// Single prescription (role-based access in controller)
router.get("/prescriptions/:id", authMiddleware, getPrescriptionById);

module.exports = router;
