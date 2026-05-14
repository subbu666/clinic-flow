const express = require("express");
const router = express.Router();
const {
  getDoctors,
  getDoctorSlots,
  createAppointment,
  getMyAppointments,
  getAllAppointments,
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
 * Doctor listing (public within auth):
 *   GET  /doctors              - List all doctors
 *   GET  /doctors/:id/slots    - Get available slots for a doctor
 *
 * Appointment management:
 *   POST   /appointments       - Book new appointment (Patients)
 *   GET    /appointments       - Get my appointments
 *   GET    /appointments/all   - Get all appointments (Doctors)
 *   PATCH  /appointments/:id/status - Update appointment status
 *   DELETE /appointments/:id   - Delete appointment
 */

// Doctor listing routes (any authenticated user)
router.get("/doctors", authMiddleware, getDoctors);
router.get("/doctors/:id/slots", authMiddleware, getDoctorSlots);

// Appointment routes
router.post(
  "/appointments",
  authMiddleware,
  roleMiddleware(ROLES.PATIENT),
  createAppointment
);

router.get("/appointments", authMiddleware, getMyAppointments);

router.get(
  "/appointments/all",
  authMiddleware,
  roleMiddleware(ROLES.DOCTOR),
  getAllAppointments
);

router.patch("/appointments/:id/status", authMiddleware, updateAppointmentStatus);

router.delete("/appointments/:id", authMiddleware, deleteAppointment);

module.exports = router;
