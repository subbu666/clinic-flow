const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { errorHandler, notFoundHandler } = require("./middlewares/errorMiddleware");

// Route imports
const authRoutes = require("./routes/authRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const userRoutes = require("./routes/userRoutes");
const prescriptionRoutes = require("./routes/prescriptionRoutes");
const billingRoutes = require("./routes/billingRoutes");

const app = express();

/**
 * CORS Configuration
 * Allows requests from the configured client URL
 * Supports credentials for cookie-based auth if needed
 */
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      process.env.CLIENT_URL || "http://localhost:5173",
      "http://localhost:3000",
      "http://localhost:4173",
    ];
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
  ],
  exposedHeaders: ["X-Total-Count", "X-Pagination"],
};

/**
 * Global Middleware
 */
app.use(cors(corsOptions));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

/**
 * Request logging middleware (development)
 */
if (process.env.NODE_ENV === "development") {
  app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
    next();
  });
}

/**
 * Health check endpoint
 * Used by monitoring services and load balancers
 */
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ClinicFlow API is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

/**
 * API Routes
 * All routes prefixed with /api
 */
app.use("/api/auth", authRoutes);
app.use("/api", appointmentRoutes);
app.use("/api", userRoutes);
app.use("/api", prescriptionRoutes);
app.use("/api", billingRoutes);

/**
 * Root endpoint
 */
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to ClinicFlow API",
    version: "1.0.0",
    documentation: "/health",
    endpoints: {
      auth: "/api/auth",
      appointments: "/api/appointments",
      doctors: "/api/doctors",
      patients: "/api/patients",
      prescriptions: "/api/prescriptions",
      bills: "/api/bills",
    },
  });
});

/**
 * Error Handling
 * 404 handler for undefined routes
 * Global error handler for all errors
 */
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
