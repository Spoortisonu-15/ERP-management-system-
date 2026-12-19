const express = require('express');
const { body } = require('express-validator');
const {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoiceStatus,
} = require('../controllers/invoiceController');
const { protect, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { INVOICE_STATUSES } = require('../models/Invoice');

const router = express.Router();

router.use(protect);

router.get('/', getInvoices);
router.get('/:id', getInvoiceById);

router.post(
  '/',
  authorizeRoles('Admin', 'Sales'),
  [
    body('salesOrder').notEmpty().withMessage('Sales Order ID is required'),
    body('taxRate').optional().isFloat({ min: 0, max: 100 }).withMessage('Tax rate must be between 0 and 100'),
    validate,
  ],
  createInvoice
);

router.patch(
  '/:id/status',
  authorizeRoles('Admin', 'Sales'),
  [
    body('status').isIn(INVOICE_STATUSES).withMessage(`Status must be one of: ${INVOICE_STATUSES.join(', ')}`),
    validate,
  ],
  updateInvoiceStatus
);

module.exports = router;
