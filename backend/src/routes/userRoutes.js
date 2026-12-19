const express = require('express');
const { body } = require('express-validator');
const { getUsers, updateUser, deleteUser } = require('../controllers/userController');
const { protect, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { USER_ROLES } = require('../models/User');

const router = express.Router();

router.use(protect, authorizeRoles('Admin'));

router.get('/', getUsers);

router.put(
  '/:id',
  [
    body('role').optional().isIn(USER_ROLES).withMessage(`Role must be one of: ${USER_ROLES.join(', ')}`),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
    validate,
  ],
  updateUser
);

router.delete('/:id', deleteUser);

module.exports = router;
