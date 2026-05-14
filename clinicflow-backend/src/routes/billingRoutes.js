const express = require("express");
const router = express.Router();
const {
  createBill,
  getBills,
  getBillById,
} = require("../controllers/billingController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const ROLES = require("../constants/roles");

/**
 * Billing Routes
 * Base path: /api
 *
 * Doctor-only:
 *   POST /bills             - Create a new bill
 *
 * All authenticated users:
 *   GET  /bills             - List bills (filtered by role)
 *   GET  /bills/:id         - Get single bill
 */

// Create bill (doctor only)
router.post(
  "/bills",
  authMiddleware,
  roleMiddleware(ROLES.DOCTOR),
  createBill
);

// List and single bill (role-filtered)
router.get("/bills", authMiddleware, getBills);
router.get("/bills/:id", authMiddleware, getBillById);

module.exports = router;
