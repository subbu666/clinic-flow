const express = require("express");
const router = express.Router();
const {
  getDoctors,
  getDoctorSlots,
  createAppointment,
  getMyAppointments,
  getAllAppointments,
  getDoctorStats,
  updateAppointmentStatus,
  deleteAppointment,
} = require("../controllers/appointmentController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const ROLES = require("../constants/roles");

/**
 * Appointment Routes
 * Base path: /api
 *
 * Doctor listing (any authenticated user):
 *   GET  /doctors                    - List all doctors (filterable by specialty, city, search)
 *   GET  /doctors/:id/slots          - Get available slots for a doctor on a date
 *
 * Appointment management:
 *   POST   /appointments             - Book new appointment (PATIENT only)
 *   GET    /appointments/stats       - Get dashboard stats  (DOCTOR only) ← must be before /:id routes
 *   GET    /appointments             - Get current user's appointments
 *   GET    /appointments/all         - Get all appointments (DOCTOR only)
 *   PATCH  /appointments/:id/status  - Update appointment status
 *   DELETE /appointments/:id         - Delete an appointment
 */

// ── Doctor routes ────────────────────────────────────────────────────────────
router.get("/doctors", authMiddleware, getDoctors);
router.get("/doctors/:id/slots", authMiddleware, getDoctorSlots);

// ── Appointment routes ───────────────────────────────────────────────────────

// Book (patient only)
router.post(
  "/appointments",
  authMiddleware,
  roleMiddleware(ROLES.PATIENT),
  createAppointment,
);

// Stats (doctor only) — declared BEFORE /:id routes so Express doesn't
// treat the literal string "stats" as an :id parameter
router.get(
  "/appointments/stats",
  authMiddleware,
  roleMiddleware(ROLES.DOCTOR),
  getDoctorStats,
);

// My appointments (role-scoped on the backend via JWT)
router.get("/appointments", authMiddleware, getMyAppointments);

// All appointments (doctor only)
router.get(
  "/appointments/all",
  authMiddleware,
  roleMiddleware(ROLES.DOCTOR),
  getAllAppointments,
);

// Update status (auth + role logic enforced inside the controller)
router.patch(
  "/appointments/:id/status",
  authMiddleware,
  updateAppointmentStatus,
);

// Delete
router.delete("/appointments/:id", authMiddleware, deleteAppointment);

module.exports = router;
