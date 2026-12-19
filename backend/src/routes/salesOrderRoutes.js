const express = require('express');
const { body } = require('express-validator');
const {
  getSalesOrders,
  getSalesOrderById,
  createSalesOrder,
  updateSalesOrder,
} = require('../controllers/salesOrderController');
const { protect, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { SALES_ORDER_STATUSES } = require('../models/SalesOrder');

const router = express.Router();

router.use(protect);

router.get('/', getSalesOrders);
router.get('/:id', getSalesOrderById);

router.post(
  '/',
  authorizeRoles('Admin', 'Sales'),
  [
    body('customer').notEmpty().withMessage('Customer is required'),
    body('products').isArray({ min: 1 }).withMessage('At least one product item is required'),
    body('products.*.product').notEmpty().withMessage('Product ID is required for each item'),
    body('products.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('status').optional().isIn(SALES_ORDER_STATUSES).withMessage('Invalid status'),
    validate,
  ],
  createSalesOrder
);

router.put(
  '/:id',
  authorizeRoles('Admin', 'Sales', 'Inventory'),
  [
    body('status').optional().isIn(SALES_ORDER_STATUSES).withMessage('Invalid status'),
    validate,
  ],
  updateSalesOrder
);

module.exports = router;
