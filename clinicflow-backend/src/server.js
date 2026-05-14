require("dotenv").config();

const connectDB = require("./config/db");
const app = require("./app");
const {
  handleUnhandledRejections,
  handleUncaughtExceptions,
} = require("./middlewares/errorMiddleware");

const PORT = process.env.PORT || 5000;

/**
 * ClinicFlow Server Entry Point
 *
 * Boot sequence:
 * 1. Handle uncaught exceptions
 * 2. Connect to MongoDB Atlas
 * 3. Start Express server
 * 4. Handle unhandled promise rejections
 */

// Handle synchronous errors that escape all try/catch blocks
handleUncaughtExceptions();

/**
 * Start the server
 */
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Start Express server
    const server = app.listen(PORT, () => {
      console.log(`============================================`);
      console.log(`  ClinicFlow Server Running`);
      console.log(`  Mode: ${process.env.NODE_ENV || "development"}`);
      console.log(`  Port: ${PORT}`);
      console.log(`  API:  http://localhost:${PORT}`);
      console.log(`  Health: http://localhost:${PORT}/health`);
      console.log(`============================================`);
    });

    // Graceful shutdown handling
    process.on("SIGTERM", () => {
      console.log("SIGTERM received. Shutting down gracefully...");
      server.close(() => {
        console.log("Server closed.");
        process.exit(0);
      });
    });

    process.on("SIGINT", () => {
      console.log("SIGINT received. Shutting down gracefully...");
      server.close(() => {
        console.log("Server closed.");
        process.exit(0);
      });
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

// Handle async errors that escape all try/catch blocks
handleUnhandledRejections();

// Boot the server
startServer();
