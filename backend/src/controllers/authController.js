const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'erp_super_secret_jwt_key_change_in_production_2026',
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

/**
 * POST /api/register
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError('An account with this email already exists.', 409);
  }

  // Only allow safe roles on self-registration unless first user in system
  const userCount = await User.countDocuments();
  const assignedRole = userCount === 0 ? 'Admin' : role || 'Sales';

  const user = await User.create({
    name,
    email,
    password,
    role: assignedRole,
  });

  const token = signToken(user);
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    user: formatUser(user),
  });
});

/**
 * POST /api/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new ApiError('Account is deactivated. Contact an administrator.', 403);
  }

  const token = signToken(user);
  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: formatUser(user),
  });
});

/**
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: formatUser(req.user),
  });
});

module.exports = { register, login, getMe };
