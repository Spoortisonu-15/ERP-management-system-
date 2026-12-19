const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verify JWT bearer token and attach authenticated user to req.user.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError('Not authorized. No token provided.', 401);
  }

  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, process.env.JWT_SECRET || 'erp_super_secret_jwt_key_change_in_production_2026');

  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new ApiError('User belonging to this token no longer exists.', 401);
  }
  if (!user.isActive) {
    throw new ApiError('Account is deactivated. Contact an administrator.', 403);
  }

  req.user = user;
  next();
});

/**
 * Restrict route access to specific user roles.
 * @param  {...string} roles Allowed roles (e.g. 'Admin', 'Sales').
 */
const authorizeRoles = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    throw new ApiError(
      `Access denied. Role '${req.user ? req.user.role : 'None'}' is not authorized for this action.`,
      403
    );
  }
  next();
};

module.exports = { protect, authorizeRoles };
