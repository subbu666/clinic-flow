const User = require("../models/User");
const PatientRecord = require("../models/PatientRecord");
const { isValidObjectId } = require("../utils/validators");

/**
 * @desc   Get all patients (for doctors)
 * @route  GET /api/patients
 * @access Private (Doctors)
 *
 * Returns a list of all users with PATIENT role
 * with optional search by name
 */
const getAllPatients = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;

    let query = { role: "PATIENT" };

    // Search by name (case-insensitive)
    if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const patients = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    return res.status(200).json({
      success: true,
      count: patients.length,
      total,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
      data: patients,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get single patient details
 * @route  GET /api/patients/:id
 * @access Private (Doctors)
 *
 * Returns patient user info + their EMR (PatientRecord) if available
 */
const getPatientById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient ID",
      });
    }

    const patient = await User.findOne({ _id: id, role: "PATIENT" }).select(
      "-password"
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    // Fetch EMR if exists
    const emr = await PatientRecord.findOne({ patientId: id });

    return res.status(200).json({
      success: true,
      data: {
        patient,
        emr: emr || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Create or update a patient EMR record
 * @route  POST /api/patients/:id/emr
 * @access Private (Doctors)
 *
 * Creates a new patient record or adds a history entry
 */
const createOrUpdateEMR = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, age, gender, historyEntry } = req.body;
    const doctorName = req.user.name;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient ID",
      });
    }

    // Verify patient exists
    const patient = await User.findOne({ _id: id, role: "PATIENT" });
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    // Find existing record or create new
    let emr = await PatientRecord.findOne({ patientId: id });

    if (!emr) {
      // Validate required fields for new record
      if (!name || !age || !gender) {
        return res.status(400).json({
          success: false,
          message: "Name, age, and gender are required to create a new patient record",
        });
      }

      emr = await PatientRecord.create({
        patientId: id,
        name: name || patient.name,
        age,
        gender,
        history: historyEntry
          ? [
              {
                ...historyEntry,
                date: new Date(),
                doctorName,
              },
            ]
          : [],
      });
    } else {
      // Update existing record
      if (name) emr.name = name;
      if (age) emr.age = age;
      if (gender) emr.gender = gender;

      // Add history entry if provided
      if (historyEntry) {
        emr.history.push({
          ...historyEntry,
          date: new Date(),
          doctorName,
        });
      }

      await emr.save();
    }

    return res.status(200).json({
      success: true,
      message: emr.history.length === 1 && !historyEntry
        ? "Patient record created"
        : "Patient record updated",
      data: emr,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get current patient's own EMR
 * @route  GET /api/patients/my-records
 * @access Private (Patients)
 */
const getMyRecords = async (req, res, next) => {
  try {
    const patientId = req.user.id;

    const emr = await PatientRecord.findOne({ patientId });

    if (!emr) {
      return res.status(404).json({
        success: false,
        message: "No medical records found for your account",
      });
    }

    return res.status(200).json({
      success: true,
      data: emr,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllPatients,
  getPatientById,
  createOrUpdateEMR,
  getMyRecords,
};
