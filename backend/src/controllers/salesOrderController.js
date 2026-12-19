const SalesOrder = require('../models/SalesOrder');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { getPaginationParams, paginateQuery } = require('../utils/pagination');

const SALES_POPULATE = [
  { path: 'customer', select: 'name contact email address company' },
  { path: 'products.product', select: 'title SKU price stock unit' },
  { path: 'createdBy', select: 'name email role' },
];

/**
 * GET /api/sales-orders
 */
const getSalesOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip, search } = getPaginationParams(req.query);
  const filter = {};

  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (search) {
    const matchingCustomers = await Customer.find({
      name: { $regex: search, $options: 'i' },
    }).select('_id');
    filter.$or = [
      { orderNumber: { $regex: search, $options: 'i' } },
      { status: { $regex: search, $options: 'i' } },
      { customer: { $in: matchingCustomers.map((c) => c._id) } },
    ];
  }

  const result = await paginateQuery(
    SalesOrder,
    filter,
    { page, limit, skip },
    { populate: SALES_POPULATE }
  );
  res.json({ success: true, ...result });
});

/**
 * GET /api/sales-orders/:id
 */
const getSalesOrderById = asyncHandler(async (req, res) => {
  const order = await SalesOrder.findById(req.params.id).populate(SALES_POPULATE);
  if (!order) throw new ApiError('Sales Order not found.', 404);
  res.json({ success: true, data: order });
});

/**
 * POST /api/sales-orders
 */
const createSalesOrder = asyncHandler(async (req, res) => {
  const { customer, products, status = 'Pending', notes } = req.body;

  const customerDoc = await Customer.findById(customer);
  if (!customerDoc) throw new ApiError('Customer not found.', 404);

  const normalizedItems = [];
  let totalPrice = 0;

  for (const item of products) {
    const productDoc = await Product.findById(item.product);
    if (!productDoc) {
      throw new ApiError(`Product not found: ${item.product}`, 404);
    }
    const qty = Number(item.quantity);
    if (productDoc.stock < qty) {
      throw new ApiError(
        `Insufficient stock for "${productDoc.title}" (Available: ${productDoc.stock}, Requested: ${qty}).`,
        400
      );
    }
    const unitPrice = item.unitPrice !== undefined ? Number(item.unitPrice) : productDoc.price;
    totalPrice += unitPrice * qty;
    normalizedItems.push({
      product: productDoc._id,
      quantity: qty,
      unitPrice,
    });
  }

  // Deduct stock if order is not Cancelled
  if (status !== 'Cancelled') {
    for (const item of normalizedItems) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }
  }

  const order = await SalesOrder.create({
    customer,
    products: normalizedItems,
    status,
    totalPrice: Math.round(totalPrice * 100) / 100,
    notes,
    createdBy: req.user._id,
  });

  const populated = await SalesOrder.findById(order._id).populate(SALES_POPULATE);
  res.status(201).json({
    success: true,
    message: 'Sales Order created successfully',
    data: populated,
  });
});

/**
 * PUT /api/sales-orders/:id
 */
const updateSalesOrder = asyncHandler(async (req, res) => {
  const order = await SalesOrder.findById(req.params.id);
  if (!order) throw new ApiError('Sales Order not found.', 404);

  const prevStatus = order.status;
  const nextStatus = req.body.status || prevStatus;

  // Restore or deduct stock on transition to/from Cancelled
  if (prevStatus !== 'Cancelled' && nextStatus === 'Cancelled') {
    for (const item of order.products) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
    }
  } else if (prevStatus === 'Cancelled' && nextStatus !== 'Cancelled') {
    for (const item of order.products) {
      const productDoc = await Product.findById(item.product);
      if (!productDoc || productDoc.stock < item.quantity) {
        throw new ApiError(`Insufficient stock to reactivate order for product ${item.product}.`, 400);
      }
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }
  }

  if (req.body.status !== undefined) order.status = req.body.status;
  if (req.body.notes !== undefined) order.notes = req.body.notes;

  await order.save();
  const populated = await SalesOrder.findById(order._id).populate(SALES_POPULATE);

  res.json({
    success: true,
    message: 'Sales Order updated successfully',
    data: populated,
  });
});

module.exports = {
  getSalesOrders,
  getSalesOrderById,
  createSalesOrder,
  updateSalesOrder,
};
