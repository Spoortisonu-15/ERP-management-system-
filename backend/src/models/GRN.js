const mongoose = require('mongoose');

const grnItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantityOrdered: {
      type: Number,
      required: true,
      min: 0,
    },
    quantityReceived: {
      type: Number,
      required: true,
      min: [1, 'Received quantity must be at least 1'],
    },
  },
  { _id: false }
);

const grnSchema = new mongoose.Schema(
  {
    grnNumber: {
      type: String,
      unique: true,
      trim: true,
    },
    purchaseOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PurchaseOrder',
      required: [true, 'Purchase Order is required'],
    },
    receivedItems: {
      type: [grnItemSchema],
      validate: [(v) => Array.isArray(v) && v.length > 0, 'At least one received item is required'],
    },
    receivedDate: {
      type: Date,
      default: Date.now,
    },
    warehouseLocation: {
      type: String,
      trim: true,
      default: 'Main Warehouse',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

grnSchema.pre('save', async function generateGrnNumber(next) {
  if (!this.grnNumber) {
    const count = await mongoose.model('GRN').countDocuments();
    this.grnNumber = `GRN-${String(count + 1001).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('GRN', grnSchema);
