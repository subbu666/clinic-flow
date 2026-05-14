const Appointment = require("../models/Appointment");
const User = require("../models/User");
const { isValidObjectId, generateTimeSlots } = require("../utils/validators");

/**
 * @desc   Get list of all doctors
 * @route  GET /api/doctors
 * @access Private
 */
const getDoctors = async (req, res, next) => {
  try {
    const doctors = await User.find({ role: "DOCTOR" })
      .select("-password")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get available time slots for a specific doctor on a date
 * @route  GET /api/doctors/:id/slots
 * @access Private
 *
 * Returns available 30-minute slots from 9 AM to 5 PM
 * Excludes slots that are already booked for the given date
 */
const getDoctorSlots = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID",
      });
    }

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Date query parameter is required (YYYY-MM-DD format)",
      });
    }

    // Verify doctor exists
    const doctor = await User.findOne({ _id: id, role: "DOCTOR" });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    // Parse date and create start/end of day
    const queryDate = new Date(date);
    if (isNaN(queryDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Please use YYYY-MM-DD",
      });
    }

    const startOfDay = new Date(queryDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(queryDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Find all confirmed appointments for this doctor on this date
    const bookedAppointments = await Appointment.find({
      doctorId: id,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $nin: ["REJECTED", "NO_SHOW"] },
    }).select("slot");

    const bookedSlots = bookedAppointments.map((appt) => appt.slot);

    // Generate available slots
    const availableSlots = generateTimeSlots(queryDate, bookedSlots);

    return res.status(200).json({
      success: true,
      data: {
        doctorId: id,
        doctorName: doctor.name,
        date: queryDate.toISOString().split("T")[0],
        availableSlots,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Book a new appointment
 * @route  POST /api/appointments
 * @access Private (Patients)
 *
 * Body: { doctorId, date, slot, reason }
 */
const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, slot, reason } = req.body;
    const patientId = req.user.id;
    const patientName = req.user.name;

    // Validate required fields
    if (!doctorId || !date || !slot || !reason) {
      return res.status(400).json({
        success: false,
        message: "Doctor ID, date, slot, and reason are required",
      });
    }

    if (!isValidObjectId(doctorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID",
      });
    }

    // Verify doctor exists
    const doctor = await User.findOne({ _id: doctorId, role: "DOCTOR" });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    // Parse and validate date
    const appointmentDate = new Date(date);
    if (isNaN(appointmentDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format",
      });
    }

    // Prevent booking past dates
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (appointmentDate < today) {
      return res.status(400).json({
        success: false,
        message: "Cannot book appointments for past dates",
      });
    }

    // Prevent booking more than 90 days in advance
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 90);
    if (appointmentDate > maxDate) {
      return res.status(400).json({
        success: false,
        message: "Cannot book appointments more than 90 days in advance",
      });
    }

    // Check if slot is already booked (double-booking prevention)
    const startOfDay = new Date(appointmentDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(appointmentDate);
    endOfDay.setHours(23, 59, 59, 999);

    const existingAppointment = await Appointment.findOne({
      doctorId,
      date: { $gte: startOfDay, $lte: endOfDay },
      slot,
      status: { $nin: ["REJECTED", "NO_SHOW"] },
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: "This time slot is already booked. Please select another slot.",
      });
    }

    // Check if patient already has an appointment at this slot with any doctor
    const patientConflict = await Appointment.findOne({
      patientId,
      date: { $gte: startOfDay, $lte: endOfDay },
      slot,
      status: { $nin: ["REJECTED", "NO_SHOW"] },
    });

    if (patientConflict) {
      return res.status(409).json({
        success: false,
        message: "You already have an appointment scheduled at this time.",
      });
    }

    // Create appointment
    const appointment = await Appointment.create({
      doctorId,
      patientId,
      doctorName: doctor.name,
      patientName,
      date: appointmentDate,
      slot,
      reason: reason.trim(),
      status: "PENDING",
    });

    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate("doctorId", "name email role clinics")
      .populate("patientId", "name email");

    return res.status(201).json({
      success: true,
      message: "Appointment booked successfully",
      data: populatedAppointment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get current user's appointments
 * @route  GET /api/appointments
 * @access Private
 *
 * Patients see their own appointments
 * Doctors see appointments assigned to them
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let query = {};
    if (userRole === "DOCTOR") {
      query.doctorId = userId;
    } else {
      query.patientId = userId;
    }

    // Optional status filter
    if (req.query.status) {
      query.status = req.query.status.toUpperCase();
    }

    // Optional date range filter
    if (req.query.fromDate && req.query.toDate) {
      query.date = {
        $gte: new Date(req.query.fromDate),
        $lte: new Date(req.query.toDate),
      };
    } else if (req.query.fromDate) {
      query.date = { $gte: new Date(req.query.fromDate) };
    } else if (req.query.toDate) {
      query.date = { $lte: new Date(req.query.toDate) };
    }

    const appointments = await Appointment.find(query)
      .populate("doctorId", "name email clinics")
      .populate("patientId", "name email")
      .sort({ date: -1, slot: 1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get all appointments (Doctor/Admin only)
 * @route  GET /api/appointments/all
 * @access Private (Doctors)
 */
const getAllAppointments = async (req, res, next) => {
  try {
    // Optional filters
    let query = {};

    if (req.query.status) {
      query.status = req.query.status.toUpperCase();
    }

    if (req.query.doctorId && isValidObjectId(req.query.doctorId)) {
      query.doctorId = req.query.doctorId;
    }

    if (req.query.patientId && isValidObjectId(req.query.patientId)) {
      query.patientId = req.query.patientId;
    }

    if (req.query.date) {
      const filterDate = new Date(req.query.date);
      const startOfDay = new Date(filterDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(filterDate);
      endOfDay.setHours(23, 59, 59, 999);
      query.date = { $gte: startOfDay, $lte: endOfDay };
    }

    const appointments = await Appointment.find(query)
      .populate("doctorId", "name email clinics")
      .populate("patientId", "name email")
      .sort({ date: -1, slot: 1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Update appointment status
 * @route  PATCH /api/appointments/:id/status
 * @access Private (Doctors for their appointments; Patients for their own)
 *
 * Valid status transitions based on role
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID",
      });
    }

    const validStatuses = ["PENDING", "CONFIRMED", "COMPLETED", "NO_SHOW", "REJECTED"];
    if (!status || !validStatuses.includes(status.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    // Find the appointment
    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // Authorization check
    const isDoctor = userRole === "DOCTOR" && appointment.doctorId.toString() === userId;
    const isPatient = userRole === "PATIENT" && appointment.patientId.toString() === userId;

    if (!isDoctor && !isPatient) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this appointment",
      });
    }

    // Patients can only cancel (REJECTED) their own pending appointments
    if (isPatient && status.toUpperCase() !== "REJECTED") {
      return res.status(403).json({
        success: false,
        message: "Patients can only cancel their appointments",
      });
    }

    if (isPatient && appointment.status !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: "Can only cancel pending appointments",
      });
    }

    // Update status
    appointment.status = status.toUpperCase();
    await appointment.save();

    const updatedAppointment = await Appointment.findById(id)
      .populate("doctorId", "name email clinics")
      .populate("patientId", "name email");

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to ${status.toUpperCase()}`,
      data: updatedAppointment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Delete an appointment
 * @route  DELETE /api/appointments/:id
 * @access Private
 */
const deleteAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID",
      });
    }

    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // Only allow deletion by the patient who booked or the assigned doctor
    const canDelete =
      (userRole === "PATIENT" && appointment.patientId.toString() === userId) ||
      (userRole === "DOCTOR" && appointment.doctorId.toString() === userId);

    if (!canDelete) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this appointment",
      });
    }

    await Appointment.deleteOne({ _id: id });

    return res.status(200).json({
      success: true,
      message: "Appointment deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDoctors,
  getDoctorSlots,
  createAppointment,
  getMyAppointments,
  getAllAppointments,
  updateAppointmentStatus,
  deleteAppointment,
};
