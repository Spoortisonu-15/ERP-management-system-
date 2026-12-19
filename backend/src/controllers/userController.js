const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { getPaginationParams, paginateQuery } = require('../utils/pagination');

/**
 * GET /api/users (Admin only)
 */
const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip, search } = getPaginationParams(req.query);
  const filter = {};

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { role: { $regex: search, $options: 'i' } },
    ];
  }
  if (req.query.role) {
    filter.role = req.query.role;
  }

  const result = await paginateQuery(User, filter, { page, limit, skip }, { select: '-password' });
  res.json({ success: true, ...result });
});

/**
 * PUT /api/users/:id (Admin only)
 */
const updateUser = asyncHandler(async (req, res) => {
  const { name, role, isActive } = req.body;
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new ApiError('User not found.', 404);
  }

  if (name !== undefined) user.name = name;
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;

  await user.save();
  res.json({ success: true, message: 'User updated successfully', data: user });
});

/**
 * DELETE /api/users/:id (Admin only)
 */
const deleteUser = asyncHandler(async (req, res) => {
  if (String(req.user._id) === String(req.params.id)) {
    throw new ApiError('You cannot delete your own active admin account.', 400);
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    throw new ApiError('User not found.', 404);
  }

  res.json({ success: true, message: 'User deleted successfully' });
});

module.exports = { getUsers, updateUser, deleteUser };
