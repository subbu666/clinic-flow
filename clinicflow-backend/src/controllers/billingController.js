const Bill = require("../models/Bill");
const { isValidObjectId } = require("../utils/validators");

/**
 * @desc   Create a new bill
 * @route  POST /api/bills
 * @access Private (Doctors)
 *
 * Body: { patientName, patientId?, items: [{label, amount}], insurance?, insuranceCoverage? }
 */
const createBill = async (req, res, next) => {
  try {
    const { patientName, patientId, items, insurance, insuranceCoverage } = req.body;

    // Validate required fields
    if (!patientName || !items) {
      return res.status(400).json({
        success: false,
        message: "Patient name and billing items are required",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one billing item is required",
      });
    }

    // Validate each item
    for (const item of items) {
      if (!item.label || item.amount === undefined || item.amount === null) {
        return res.status(400).json({
          success: false,
          message: "Each billing item must have a label and amount",
        });
      }
      if (typeof item.amount !== "number" || item.amount < 0) {
        return res.status(400).json({
          success: false,
          message: "Item amount must be a non-negative number",
        });
      }
    }

    // Calculate subtotal
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);

    // Calculate total with insurance if applicable
    let total = subtotal;
    const hasInsurance = insurance === true;
    const coverage = hasInsurance ? parseFloat(insuranceCoverage) || 0 : 0;

    if (hasInsurance && coverage > 0) {
      const discount = subtotal * (coverage / 100);
      total = Math.max(0, subtotal - discount);
    }

    // Build bill data
    const billData = {
      patientName: patientName.trim(),
      items: items.map((item) => ({
        label: item.label.trim(),
        amount: item.amount,
      })),
      insurance: hasInsurance,
      insuranceCoverage: coverage,
      total,
    };

    // Add patientId if provided and valid
    if (patientId && isValidObjectId(patientId)) {
      billData.patientId = patientId;
    }

    const bill = await Bill.create(billData);

    return res.status(201).json({
      success: true,
      message: "Bill created successfully",
      data: bill,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get all bills with optional filters
 * @route  GET /api/bills
 * @access Private
 *
 * Doctors see all bills
 * Patients see bills matching their name
 */
const getBills = async (req, res, next) => {
  try {
    const userRole = req.user.role;
    const userName = req.user.name;

    let query = {};

    if (userRole === "PATIENT") {
      // Patients see bills where patientName matches their name
      query.patientName = { $regex: new RegExp(userName, "i") };
    }

    // Optional patient name filter (for doctors)
    if (userRole === "DOCTOR" && req.query.patientName) {
      query.patientName = {
        $regex: req.query.patientName,
        $options: "i",
      };
    }

    // Optional date range filter
    if (req.query.fromDate || req.query.toDate) {
      query.createdAt = {};
      if (req.query.fromDate) {
        query.createdAt.$gte = new Date(req.query.fromDate);
      }
      if (req.query.toDate) {
        query.createdAt.$lte = new Date(req.query.toDate);
      }
    }

    const bills = await Bill.find(query).sort({ createdAt: -1 });

    // Calculate summary statistics for doctors
    let summary = null;
    if (userRole === "DOCTOR") {
      const totalRevenue = bills.reduce((sum, bill) => sum + bill.total, 0);
      const totalBills = bills.length;
      const insuredBills = bills.filter((b) => b.insurance).length;

      summary = {
        totalRevenue,
        totalBills,
        insuredBills,
        averageBillAmount: totalBills > 0 ? totalRevenue / totalBills : 0,
      };
    }

    return res.status(200).json({
      success: true,
      count: bills.length,
      ...(summary && { summary }),
      data: bills,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Get a single bill by ID
 * @route  GET /api/bills/:id
 * @access Private
 */
const getBillById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;
    const userName = req.user.name;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bill ID",
      });
    }

    const bill = await Bill.findById(id);

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found",
      });
    }

    // Patients can only view their own bills
    if (userRole === "PATIENT") {
      const nameMatch = bill.patientName.toLowerCase() === userName.toLowerCase();
      if (!nameMatch) {
        return res.status(403).json({
          success: false,
          message: "Not authorized to view this bill",
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: bill,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBill,
  getBills,
  getBillById,
};
