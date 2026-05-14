/**
 * Centralized Error Handling Middleware
 * Catches all errors thrown in the application and returns consistent responses
 *
 * Error types handled:
 * - Mongoose validation errors
 * - Mongoose duplicate key errors (unique constraint violations)
 * - Mongoose cast errors (invalid ObjectId)
 * - JWT errors
 * - Custom operational errors
 * - Generic server errors
 */

/**
 * Custom AppError class for operational errors
 * These are predictable errors that we want to handle gracefully
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Global error handling middleware
 * Must have 4 parameters to be recognized as error middleware by Express
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  console.error("Error:", err);

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((val) => val.message);
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: messages,
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({
      success: false,
      message: `Duplicate field value: ${field}. Please use another value.`,
    });
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}`,
    });
  }

  // Mongoose strict populate error
  if (err.name === "StrictPopulateError") {
    return res.status(400).json({
      success: false,
      message: "Invalid reference in query",
    });
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      success: false,
      message: "Invalid token. Please login again.",
    });
  }

  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Token expired. Please login again.",
    });
  }

  // Operational errors (custom AppError)
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Mongoose server selection error (DB down)
  if (err.name === "MongooseServerSelectionError") {
    return res.status(503).json({
      success: false,
      message: "Database service unavailable. Please try again later.",
    });
  }

  // Default: internal server error
  return res.status(500).json({
    success: false,
    message: error.message || "Internal server error",
  });
};

/**
 * Handle unhandled promise rejections
 * Prevents the application from crashing on unhandled async errors
 */
const handleUnhandledRejections = () => {
  process.on("unhandledRejection", (err) => {
    console.error("UNHANDLED REJECTION:", err.name, err.message);
    // Graceful shutdown
    process.exit(1);
  });
};

/**
 * Handle uncaught exceptions
 * Catches synchronous errors that weren't caught anywhere
 */
const handleUncaughtExceptions = () => {
  process.on("uncaughtException", (err) => {
    console.error("UNCAUGHT EXCEPTION:", err.name, err.message);
    process.exit(1);
  });
};

/**
 * 404 Not Found handler for undefined routes
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
};

module.exports = {
  AppError,
  errorHandler,
  notFoundHandler,
  handleUnhandledRejections,
  handleUncaughtExceptions,
};
