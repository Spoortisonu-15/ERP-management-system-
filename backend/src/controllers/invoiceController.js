const Invoice = require('../models/Invoice');
const SalesOrder = require('../models/SalesOrder');
const Customer = require('../models/Customer');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { getPaginationParams, paginateQuery } = require('../utils/pagination');

const INVOICE_POPULATE = [
  {
    path: 'salesOrder',
    select: 'orderNumber status totalPrice products createdAt',
    populate: { path: 'products.product', select: 'title SKU price unit' },
  },
  { path: 'customer', select: 'name contact email address company' },
  { path: 'createdBy', select: 'name email' },
];

/**
 * GET /api/invoices
 */
const getInvoices = asyncHandler(async (req, res) => {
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
      { invoiceNumber: { $regex: search, $options: 'i' } },
      { status: { $regex: search, $options: 'i' } },
      { customer: { $in: matchingCustomers.map((c) => c._id) } },
    ];
  }

  const result = await paginateQuery(
    Invoice,
    filter,
    { page, limit, skip },
    { populate: INVOICE_POPULATE }
  );
  res.json({ success: true, ...result });
});

/**
 * GET /api/invoices/:id
 */
const getInvoiceById = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id).populate(INVOICE_POPULATE);
  if (!invoice) throw new ApiError('Invoice not found.', 404);
  res.json({ success: true, data: invoice });
});

/**
 * POST /api/invoices
 */
const createInvoice = asyncHandler(async (req, res) => {
  const { salesOrder: salesOrderId, taxRate = 10, dueDate, notes } = req.body;

  const salesOrder = await SalesOrder.findById(salesOrderId);
  if (!salesOrder) throw new ApiError('Sales Order not found.', 404);
  if (salesOrder.status === 'Cancelled') {
    throw new ApiError('Cannot generate an invoice for a cancelled Sales Order.', 400);
  }

  const existing = await Invoice.findOne({ salesOrder: salesOrderId });
  if (existing) {
    throw new ApiError(`Invoice ${existing.invoiceNumber} already exists for this Sales Order.`, 409);
  }

  const subtotal = Number(salesOrder.totalPrice);
  const rate = Number(taxRate);
  const taxAmount = Math.round(subtotal * (rate / 100) * 100) / 100;
  const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;

  const defaultDue = new Date();
  defaultDue.setDate(defaultDue.getDate() + 30);

  const invoice = await Invoice.create({
    salesOrder: salesOrder._id,
    customer: salesOrder.customer,
    subtotal,
    taxRate: rate,
    taxAmount,
    totalAmount,
    dueDate: dueDate || defaultDue,
    notes,
    createdBy: req.user._id,
  });

  const populated = await Invoice.findById(invoice._id).populate(INVOICE_POPULATE);
  res.status(201).json({
    success: true,
    message: `Invoice ${populated.invoiceNumber} generated successfully`,
    data: populated,
  });
});

/**
 * PATCH /api/invoices/:id/status
 */
const updateInvoiceStatus = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw new ApiError('Invoice not found.', 404);

  invoice.status = req.body.status;
  await invoice.save();

  const populated = await Invoice.findById(invoice._id).populate(INVOICE_POPULATE);
  res.json({
    success: true,
    message: `Invoice marked as ${invoice.status}`,
    data: populated,
  });
});

module.exports = {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoiceStatus,
};
