const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Verify JWT Bearer token and attach fresh non-suspended user to req.user.
 */
exports.protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Not authorized, no token"
      });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        message: "Not authorized, no token"
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "JWT secret not configured"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "Not authorized, user not found"
      });
    }

    if (user.isSuspended === true) {
      return res.status(403).json({
        message: "Your account has been suspended by an administrator"
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("JWT ERROR:", error.message);
    return res.status(401).json({
      message: "Token is not valid"
    });
  }
};

/**
 * Attach req.user if a valid Bearer token for a non-suspended user is present;
 * otherwise continue with req.user = null.
 */
exports.optionalAuth = async (req, res, next) => {
  req.user = null;

  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ") && process.env.JWT_SECRET) {
      const token = authHeader.split(" ")[1];
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select("-password");
        if (user && !user.isSuspended) {
          req.user = user;
        }
      }
    }
  } catch (_error) {
    req.user = null;
  }

  next();
};

/**
 * Restrict access to users whose role is included in the allowed roles list.
 */
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to perform this action"
      });
    }
    next();
  };
};

/**
 * Ensure req.user is an expert whose application has been approved by an admin.
 */
exports.requireApprovedExpert = (req, res, next) => {
  if (!req.user || req.user.role !== "expert") {
    return res.status(403).json({
      message: "Only verified experts can perform this action"
    });
  }

  if (req.user.approvalStatus === "pending") {
    return res.status(403).json({
      message: "Your expert account is pending admin approval"
    });
  }

  if (req.user.approvalStatus === "rejected") {
    return res.status(403).json({
      message: "Your expert application was rejected by an administrator"
    });
  }

  if (req.user.approvalStatus !== "approved") {
    return res.status(403).json({
      message: "Expert account is not approved"
    });
  }

  next();
};
