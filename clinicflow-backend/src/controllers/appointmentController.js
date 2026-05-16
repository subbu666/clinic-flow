const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const User = require("../models/User");
const { isValidObjectId, generateTimeSlots } = require("../utils/validators");

/**
 * @desc   Get list of all doctors with optional filters
 * @route  GET /api/doctors?specialty=&city=&search=
 * @access Private
 */
const getDoctors = async (req, res, next) => {
  try {
    const { specialty, city, search } = req.query;

    const query = { role: "DOCTOR" };

    if (specialty) {
      query.specialty = { $regex: new RegExp(`^${specialty}$`, "i") };
    }

    if (city) {
      query.city = { $regex: new RegExp(`^${city}$`, "i") };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { specialty: { $regex: search, $options: "i" } },
      ];
    }

    const doctors = await User.find(query)
      .select("-password")
      .sort({ name: 1 });

    // Normalise _id → id so the frontend Doctor type works correctly
    const data = doctors.map((d) => ({
      id: d._id.toString(),
      name: d.name,
      email: d.email,
      specialty: d.specialty ?? null,
      city: d.city ?? null,
      experience: d.experience ?? null,
      fee: d.fee ?? null,
      rating: d.rating ?? null,
      clinics: d.clinics,
    }));

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get available time slots for a specific doctor on a date
 * @route  GET /api/doctors/:id/slots?date=YYYY-MM-DD
 * @access Private
 *
 * Returns available 30-minute slots from 9 AM to 5 PM,
 * excluding slots already booked for the given date.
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

    const doctor = await User.findOne({ _id: id, role: "DOCTOR" });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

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

    const bookedAppointments = await Appointment.find({
      doctorId: id,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $nin: ["REJECTED", "NO_SHOW"] },
    }).select("slot");

    const bookedSlots = bookedAppointments.map((appt) => appt.slot);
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
 * @access Private (PATIENT only)
 *
 * Body: { doctorId, date, slot, reason }
 */
const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, slot, reason } = req.body;
    const patientId = req.user.id;
    const patientName = req.user.name;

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

    const doctor = await User.findOne({ _id: doctorId, role: "DOCTOR" });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    const appointmentDate = new Date(date);
    if (isNaN(appointmentDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (appointmentDate < today) {
      return res.status(400).json({
        success: false,
        message: "Cannot book appointments for past dates",
      });
    }

    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 90);
    if (appointmentDate > maxDate) {
      return res.status(400).json({
        success: false,
        message: "Cannot book appointments more than 90 days in advance",
      });
    }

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
        message:
          "This time slot is already booked. Please select another slot.",
      });
    }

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

    const populated = await Appointment.findById(appointment._id)
      .populate("doctorId", "name email role clinics specialty city")
      .populate("patientId", "name email");

    return res.status(201).json({
      success: true,
      message: "Appointment booked successfully",
      data: populated,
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
 * Patients see their own; doctors see appointments assigned to them.
 * Supports optional filters: status, fromDate, toDate
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    const query =
      userRole === "DOCTOR" ? { doctorId: userId } : { patientId: userId };

    if (req.query.status) {
      query.status = req.query.status.toUpperCase();
    }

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
      .populate("doctorId", "name email clinics specialty city")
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
 * @desc   Get all appointments (doctor-scoped or admin view)
 * @route  GET /api/appointments/all
 * @access Private (DOCTOR only)
 *
 * Supports optional filters: status, doctorId, patientId, date
 */
const getAllAppointments = async (req, res, next) => {
  try {
    const query = {};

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
      .populate("doctorId", "name email clinics specialty city")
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
 * @desc   Get dashboard stats for the authenticated doctor
 * @route  GET /api/appointments/stats
 * @access Private (DOCTOR only)
 *
 * Returns aggregate counts in a single DB round-trip:
 *   todayCount, pendingCount, confirmedCount, completedCount,
 *   noShowCount, noShowRate (%), totalCount
 */
const getDoctorStats = async (req, res, next) => {
  try {
    const doctorId = new mongoose.Types.ObjectId(req.user.id);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const [result] = await Appointment.aggregate([
      { $match: { doctorId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          today: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$date", startOfDay] },
                    { $lte: ["$date", endOfDay] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          pending: { $sum: { $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0] } },
          confirmed: {
            $sum: { $cond: [{ $eq: ["$status", "CONFIRMED"] }, 1, 0] },
          },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] },
          },
          noShow: { $sum: { $cond: [{ $eq: ["$status", "NO_SHOW"] }, 1, 0] } },
        },
      },
    ]);

    const s = result ?? {
      total: 0,
      today: 0,
      pending: 0,
      confirmed: 0,
      completed: 0,
      noShow: 0,
    };

    return res.status(200).json({
      success: true,
      data: {
        todayCount: s.today,
        pendingCount: s.pending,
        confirmedCount: s.confirmed,
        completedCount: s.completed,
        noShowCount: s.noShow,
        totalCount: s.total,
        noShowRate: s.total > 0 ? Math.round((s.noShow / s.total) * 100) : 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Update appointment status
 * @route  PATCH /api/appointments/:id/status
 * @access Private
 *
 * Doctors:  PENDING → CONFIRMED | REJECTED
 *           CONFIRMED → COMPLETED | NO_SHOW | REJECTED
 * Patients: PENDING → REJECTED (cancel only)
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

    const validStatuses = [
      "PENDING",
      "CONFIRMED",
      "COMPLETED",
      "NO_SHOW",
      "REJECTED",
    ];
    if (!status || !validStatuses.includes(status.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    const isDoctor =
      userRole === "DOCTOR" && appointment.doctorId.toString() === userId;
    const isPatient =
      userRole === "PATIENT" && appointment.patientId.toString() === userId;

    if (!isDoctor && !isPatient) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this appointment",
      });
    }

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

    appointment.status = status.toUpperCase();
    await appointment.save();

    const updated = await Appointment.findById(id)
      .populate("doctorId", "name email clinics specialty city")
      .populate("patientId", "name email");

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to ${status.toUpperCase()}`,
      data: updated,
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
  getDoctorStats,
  updateAppointmentStatus,
  deleteAppointment,
};
