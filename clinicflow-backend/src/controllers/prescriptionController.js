const Prescription = require("../models/Prescription");
const PatientRecord = require("../models/PatientRecord");
const { generatePrescription: generateAIPrescription } = require("../services/aiService");
const { isValidObjectId } = require("../utils/validators");

/**
 * @desc   Create a new prescription with optional AI medicine suggestions
 * @route  POST /api/prescriptions
 * @access Private (Doctors)
 *
 * Body: { patientName, diagnosis, medicines?, notes?, useAI? }
 * If useAI is true and medicines not provided, calls Groq AI for suggestions
 */
const createPrescription = async (req, res, next) => {
  try {
    const { patientName, diagnosis, medicines, notes, useAI, patientId } = req.body;
    const doctorId = req.user.id;

    // Validate required fields
    if (!patientName || !diagnosis) {
      return res.status(400).json({
        success: false,
        message: "Patient name and diagnosis are required",
      });
    }

    let finalMedicines = medicines;
    let aiSuggestion = null;

    // Use AI to suggest medicines if requested and no medicines provided
    if (useAI && (!medicines || medicines.length === 0)) {
      try {
        aiSuggestion = await generateAIPrescription(diagnosis);

        if (aiSuggestion.error) {
          return res.status(500).json({
            success: false,
            message: `AI suggestion failed: ${aiSuggestion.error}`,
            diagnosis,
          });
        }

        if (aiSuggestion.medicines && aiSuggestion.medicines.length > 0) {
          finalMedicines = aiSuggestion.medicines;
        } else {
          return res.status(400).json({
            success: false,
            message:
              "AI could not generate medicine suggestions for this diagnosis. Please enter medicines manually.",
            diagnosis,
          });
        }
      } catch (aiError) {
        console.error("AI Service Error:", aiError.message);
        return res.status(500).json({
          success: false,
          message: "AI service temporarily unavailable. Please enter medicines manually.",
        });
      }
    }

    // Validate medicines array
    if (!finalMedicines || !Array.isArray(finalMedicines) || finalMedicines.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one medicine is required. Enable useAI for auto-suggestions.",
      });
    }

    // Validate each medicine entry
    for (const med of finalMedicines) {
      if (!med.name || !med.dosage || !med.frequency || !med.duration) {
        return res.status(400).json({
          success: false,
          message:
            "Each medicine must have name, dosage, frequency, and duration",
        });
      }
    }

    // Create prescription
    const prescription = await Prescription.create({
      doctorId,
      patientName: patientName.trim(),
      diagnosis: diagnosis.trim(),
      medicines: finalMedicines.map((med) => ({
        name: med.name.trim(),
        dosage: med.dosage.trim(),
        frequency: med.frequency.trim(),
        duration: med.duration.trim(),
      })),
      notes: notes ? notes.trim() : undefined,
    });

    // If patientId provided, auto-add to their EMR history
    if (patientId && isValidObjectId(patientId)) {
      try {
        const emr = await PatientRecord.findOne({ patientId });
        if (emr) {
          emr.history.push({
            date: new Date(),
            diagnosis: diagnosis.trim(),
            treatment: `Prescribed: ${finalMedicines.map((m) => m.name).join(", ")}`,
            notes: notes ? notes.trim() : undefined,
            doctorName: req.user.name,
          });
          await emr.save();
        }
      } catch (emrError) {
        // Non-critical: log but don't fail the prescription creation
        console.error("Failed to update EMR:", emrError.message);
      }
    }

    const response = {
      success: true,
      message: "Prescription created successfully",
      data: prescription,
    };

    // Include AI disclaimer if AI was used
    if (aiSuggestion) {
      response.aiDisclaimer = aiSuggestion.disclaimer;
    }

    return res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get prescriptions
 * @route  GET /api/prescriptions
 * @access Private
 *
 * Doctors see prescriptions they created
 * Patients see prescriptions for their name (matched by logged-in user's name)
 */
const getPrescriptions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const userName = req.user.name;

    let query = {};

    if (userRole === "DOCTOR") {
      query.doctorId = userId;
    } else {
      // Patients see prescriptions where patientName matches their name
      query.patientName = { $regex: new RegExp(userName, "i") };
    }

    // Optional diagnosis filter
    if (req.query.diagnosis) {
      query.diagnosis = {
        $regex: req.query.diagnosis,
        $options: "i",
      };
    }

    // Optional patient name filter (for doctors)
    if (userRole === "DOCTOR" && req.query.patientName) {
      query.patientName = {
        $regex: req.query.patientName,
        $options: "i",
      };
    }

    const prescriptions = await Prescription.find(query)
      .populate("doctorId", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: prescriptions.length,
      data: prescriptions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get a single prescription by ID
 * @route  GET /api/prescriptions/:id
 * @access Private
 */
const getPrescriptionById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;
    const userName = req.user.name;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid prescription ID",
      });
    }

    const prescription = await Prescription.findById(id).populate(
      "doctorId",
      "name email"
    );

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: "Prescription not found",
      });
    }

    // Authorization: doctors can view their own, patients can view their own
    const isDoctor =
      userRole === "DOCTOR" && prescription.doctorId._id.toString() === userId;
    const isPatient =
      userRole === "PATIENT" &&
      prescription.patientName.toLowerCase() === userName.toLowerCase();

    if (!isDoctor && !isPatient) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this prescription",
      });
    }

    return res.status(200).json({
      success: true,
      data: prescription,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get AI medicine suggestions for a diagnosis
 * @route  POST /api/prescriptions/ai-suggest
 * @access Private (Doctors)
 *
 * Returns AI-generated medicine suggestions without creating a prescription
 */
const getAISuggestions = async (req, res, next) => {
  try {
    const { diagnosis } = req.body;

    if (!diagnosis || diagnosis.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Diagnosis is required",
      });
    }

    const aiResult = await generateAIPrescription(diagnosis);

    if (aiResult.error) {
      return res.status(500).json({
        success: false,
        message: aiResult.error,
      });
    }

    return res.status(200).json({
      success: true,
      data: aiResult,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPrescription,
  getPrescriptions,
  getPrescriptionById,
  getAISuggestions,
};
