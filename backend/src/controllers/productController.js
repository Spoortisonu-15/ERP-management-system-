const Product = require('../models/Product');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { getPaginationParams, paginateQuery } = require('../utils/pagination');

/**
 * GET /api/products
 */
const getProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip, search } = getPaginationParams(req.query);
  const filter = {};

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { SKU: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } },
    ];
  }
  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.lowStock === 'true') {
    filter.$expr = { $lte: ['$stock', '$reorderLevel'] };
  }

  const result = await paginateQuery(Product, filter, { page, limit, skip });
  res.json({ success: true, ...result });
});

/**
 * GET /api/products/:id
 */
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError('Product not found.', 404);
  res.json({ success: true, data: product });
});

/**
 * POST /api/products
 */
const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(req.body);
  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: product,
  });
});

/**
 * PUT /api/products/:id
 */
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!product) throw new ApiError('Product not found.', 404);
  res.json({
    success: true,
    message: 'Product updated successfully',
    data: product,
  });
});

/**
 * DELETE /api/products/:id
 */
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError('Product not found.', 404);
  res.json({ success: true, message: 'Product deleted successfully' });
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
