const express = require('express');
const { body } = require('express-validator');
const { getGRNs, createGRN } = require('../controllers/grnController');
const { protect, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', getGRNs);

router.post(
  '/',
  authorizeRoles('Admin', 'Inventory', 'Purchase'),
  [
    body('purchaseOrder').notEmpty().withMessage('Purchase Order ID is required'),
    body('receivedItems').isArray({ min: 1 }).withMessage('At least one received item is required'),
    body('receivedItems.*.product').notEmpty().withMessage('Product ID is required'),
    body('receivedItems.*.quantityReceived')
      .isInt({ min: 1 })
      .withMessage('Received quantity must be at least 1'),
    validate,
  ],
  createGRN
);

module.exports = router;
