const mongoose = require('mongoose');

const SALES_ORDER_STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

const salesOrderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0, 'Unit price cannot be negative'],
    },
  },
  { _id: false }
);

const salesOrderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
    },
    products: {
      type: [salesOrderItemSchema],
      validate: [(v) => Array.isArray(v) && v.length > 0, 'At least one product is required'],
    },
    status: {
      type: String,
      enum: SALES_ORDER_STATUSES,
      default: 'Pending',
    },
    totalPrice: {
      type: Number,
      required: true,
      min: [0, 'Total price cannot be negative'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

salesOrderSchema.pre('save', async function generateOrderNumber(next) {
  if (!this.orderNumber) {
    const count = await mongoose.model('SalesOrder').countDocuments();
    this.orderNumber = `SO-${String(count + 1001).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('SalesOrder', salesOrderSchema);
module.exports.SALES_ORDER_STATUSES = SALES_ORDER_STATUSES;
