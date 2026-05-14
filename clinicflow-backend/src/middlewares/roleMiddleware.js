const ROLES = require("../constants/roles");

/**
 * Role-based access control middleware factory
 * Returns middleware that checks if the authenticated user has one of the allowed roles
 *
 * Usage:
 *   router.get("/admin-only", roleMiddleware(ROLES.DOCTOR), handler);
 *   router.get("/any-user", roleMiddleware(ROLES.PATIENT, ROLES.DOCTOR), handler);
 *
 * @param  {...string} allowedRoles - Roles that are permitted to access the route
 * @returns {Function} Express middleware
 */
const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    // authMiddleware must run before this middleware
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please login.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role(s): ${allowedRoles.join(", ")}. Your role: ${req.user.role}.`,
      });
    }

    next();
  };
};

module.exports = roleMiddleware;
