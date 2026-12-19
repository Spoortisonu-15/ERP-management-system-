const GRN = require('../models/GRN');
const PurchaseOrder = require('../models/PurchaseOrder');
const Product = require('../models/Product');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { getPaginationParams, paginateQuery } = require('../utils/pagination');

const GRN_POPULATE = [
  {
    path: 'purchaseOrder',
    select: 'orderNumber status totalCost supplier',
    populate: { path: 'supplier', select: 'name contact' },
  },
  { path: 'receivedItems.product', select: 'title SKU stock unit' },
  { path: 'receivedBy', select: 'name email role' },
];

/**
 * GET /api/grn
 */
const getGRNs = asyncHandler(async (req, res) => {
  const { page, limit, skip, search } = getPaginationParams(req.query);
  const filter = {};
  if (search) {
    filter.$or = [
      { grnNumber: { $regex: search, $options: 'i' } },
      { warehouseLocation: { $regex: search, $options: 'i' } },
    ];
  }

  const result = await paginateQuery(
    GRN,
    filter,
    { page, limit, skip },
    { populate: GRN_POPULATE }
  );
  res.json({ success: true, ...result });
});

/**
 * POST /api/grn (linked to Purchase Order)
 * Automatically increments product stock and updates PO received quantities & status.
 */
const createGRN = asyncHandler(async (req, res) => {
  const { purchaseOrder: poId, receivedItems, warehouseLocation, notes, receivedDate } = req.body;

  const po = await PurchaseOrder.findById(poId);
  if (!po) throw new ApiError('Purchase Order not found.', 404);
  if (po.status === 'Cancelled') {
    throw new ApiError('Cannot create GRN for a cancelled Purchase Order.', 400);
  }
  if (po.status === 'Received') {
    throw new ApiError('This Purchase Order has already been fully received.', 400);
  }

  const formattedItems = [];

  for (const item of receivedItems) {
    const poItem = po.products.find(
      (p) => String(p.product) === String(item.product)
    );
    if (!poItem) {
      throw new ApiError(`Product ${item.product} does not belong to Purchase Order ${po.orderNumber}.`, 400);
    }

    const qtyReceived = Number(item.quantityReceived);
    const remaining = poItem.quantity - (poItem.receivedQuantity || 0);
    if (qtyReceived > remaining) {
      throw new ApiError(
        `Received quantity (${qtyReceived}) exceeds remaining ordered quantity (${remaining}).`,
        400
      );
    }

    poItem.receivedQuantity = (poItem.receivedQuantity || 0) + qtyReceived;
    await Product.findByIdAndUpdate(poItem.product, { $inc: { stock: qtyReceived } });

    formattedItems.push({
      product: poItem.product,
      quantityOrdered: poItem.quantity,
      quantityReceived: qtyReceived,
    });
  }

  const allReceived = po.products.every((p) => (p.receivedQuantity || 0) >= p.quantity);
  po.status = allReceived ? 'Received' : 'Partially Received';
  await po.save();

  const grn = await GRN.create({
    purchaseOrder: po._id,
    receivedItems: formattedItems,
    warehouseLocation: warehouseLocation || 'Main Warehouse',
    receivedDate: receivedDate || new Date(),
    notes,
    receivedBy: req.user._id,
  });

  const populated = await GRN.findById(grn._id).populate(GRN_POPULATE);
  res.status(201).json({
    success: true,
    message: `GRN ${populated.grnNumber} recorded and inventory stock updated.`,
    data: populated,
  });
});

module.exports = { getGRNs, createGRN };
