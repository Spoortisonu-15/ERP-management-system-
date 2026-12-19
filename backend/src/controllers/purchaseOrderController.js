const PurchaseOrder = require('../models/PurchaseOrder');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { getPaginationParams, paginateQuery } = require('../utils/pagination');

const PURCHASE_POPULATE = [
  { path: 'supplier', select: 'name contact email address company' },
  { path: 'products.product', select: 'title SKU price stock unit' },
  { path: 'createdBy', select: 'name email role' },
];

/**
 * GET /api/purchase-orders
 */
const getPurchaseOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip, search } = getPaginationParams(req.query);
  const filter = {};

  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (search) {
    const matchingSuppliers = await Supplier.find({
      name: { $regex: search, $options: 'i' },
    }).select('_id');
    filter.$or = [
      { orderNumber: { $regex: search, $options: 'i' } },
      { status: { $regex: search, $options: 'i' } },
      { supplier: { $in: matchingSuppliers.map((s) => s._id) } },
    ];
  }

  const result = await paginateQuery(
    PurchaseOrder,
    filter,
    { page, limit, skip },
    { populate: PURCHASE_POPULATE }
  );
  res.json({ success: true, ...result });
});

/**
 * GET /api/purchase-orders/:id
 */
const getPurchaseOrderById = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findById(req.params.id).populate(PURCHASE_POPULATE);
  if (!order) throw new ApiError('Purchase Order not found.', 404);
  res.json({ success: true, data: order });
});

/**
 * POST /api/purchase-orders
 */
const createPurchaseOrder = asyncHandler(async (req, res) => {
  const { supplier, products, status = 'Pending', expectedDate, notes } = req.body;

  const supplierDoc = await Supplier.findById(supplier);
  if (!supplierDoc) throw new ApiError('Supplier not found.', 404);

  const normalizedItems = [];
  let totalCost = 0;

  for (const item of products) {
    const productDoc = await Product.findById(item.product);
    if (!productDoc) {
      throw new ApiError(`Product not found: ${item.product}`, 404);
    }
    const qty = Number(item.quantity);
    const unitCost = item.unitCost !== undefined ? Number(item.unitCost) : productDoc.price;
    totalCost += unitCost * qty;
    normalizedItems.push({
      product: productDoc._id,
      quantity: qty,
      unitCost,
      receivedQuantity: 0,
    });
  }

  const order = await PurchaseOrder.create({
    supplier,
    products: normalizedItems,
    status,
    totalCost: Math.round(totalCost * 100) / 100,
    expectedDate,
    notes,
    createdBy: req.user._id,
  });

  const populated = await PurchaseOrder.findById(order._id).populate(PURCHASE_POPULATE);
  res.status(201).json({
    success: true,
    message: 'Purchase Order created successfully',
    data: populated,
  });
});

/**
 * PUT /api/purchase-orders/:id
 */
const updatePurchaseOrder = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findById(req.params.id);
  if (!order) throw new ApiError('Purchase Order not found.', 404);

  if (req.body.status !== undefined) order.status = req.body.status;
  if (req.body.expectedDate !== undefined) order.expectedDate = req.body.expectedDate;
  if (req.body.notes !== undefined) order.notes = req.body.notes;

  await order.save();
  const populated = await PurchaseOrder.findById(order._id).populate(PURCHASE_POPULATE);

  res.json({
    success: true,
    message: 'Purchase Order updated successfully',
    data: populated,
  });
});

module.exports = {
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  updatePurchaseOrder,
};
