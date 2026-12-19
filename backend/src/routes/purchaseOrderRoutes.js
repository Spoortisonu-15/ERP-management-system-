const express = require('express');
const { body } = require('express-validator');
const {
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  updatePurchaseOrder,
} = require('../controllers/purchaseOrderController');
const { protect, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { PURCHASE_ORDER_STATUSES } = require('../models/PurchaseOrder');

const router = express.Router();

router.use(protect);

router.get('/', getPurchaseOrders);
router.get('/:id', getPurchaseOrderById);

router.post(
  '/',
  authorizeRoles('Admin', 'Purchase', 'Inventory'),
  [
    body('supplier').notEmpty().withMessage('Supplier is required'),
    body('products').isArray({ min: 1 }).withMessage('At least one product item is required'),
    body('products.*.product').notEmpty().withMessage('Product ID is required for each item'),
    body('products.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('status').optional().isIn(PURCHASE_ORDER_STATUSES).withMessage('Invalid status'),
    validate,
  ],
  createPurchaseOrder
);

router.put(
  '/:id',
  authorizeRoles('Admin', 'Purchase', 'Inventory'),
  [
    body('status').optional().isIn(PURCHASE_ORDER_STATUSES).withMessage('Invalid status'),
    validate,
  ],
  updatePurchaseOrder
);

module.exports = router;
