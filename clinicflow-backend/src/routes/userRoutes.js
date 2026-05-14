const express = require("express");
const router = express.Router();
const {
  getAllPatients,
  getPatientById,
  createOrUpdateEMR,
  getMyRecords,
} = require("../controllers/userController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const ROLES = require("../constants/roles");

/**
 * Patient / EMR Routes
 * Base path: /api
 *
 * Doctor-only routes:
 *   GET   /patients         - List all patients
 *   GET   /patients/:id     - Get patient details with EMR
 *   POST  /patients/:id/emr - Create/update patient EMR
 *
 * Patient routes:
 *   GET   /patients/my-records - Get own medical records
 */

// Doctor-only: Patient management
router.get(
  "/patients",
  authMiddleware,
  roleMiddleware(ROLES.DOCTOR),
  getAllPatients
);

router.get(
  "/patients/:id",
  authMiddleware,
  roleMiddleware(ROLES.DOCTOR),
  getPatientById
);

router.post(
  "/patients/:id/emr",
  authMiddleware,
  roleMiddleware(ROLES.DOCTOR),
  createOrUpdateEMR
);

// Patient: Own records
router.get(
  "/patients/my-records",
  authMiddleware,
  roleMiddleware(ROLES.PATIENT),
  getMyRecords
);

module.exports = router;
