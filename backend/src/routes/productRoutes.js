const express = require('express');
const { body } = require('express-validator');
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const productValidation = [
  body('title').trim().notEmpty().withMessage('Product title is required'),
  body('SKU').trim().notEmpty().withMessage('SKU is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('reorderLevel').optional().isInt({ min: 0 }).withMessage('Reorder level must be non-negative'),
  validate,
];

router.use(protect);

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', authorizeRoles('Admin', 'Inventory', 'Purchase'), productValidation, createProduct);
router.put('/:id', authorizeRoles('Admin', 'Inventory', 'Purchase'), productValidation, updateProduct);
router.delete('/:id', authorizeRoles('Admin', 'Inventory'), deleteProduct);

module.exports = router;
