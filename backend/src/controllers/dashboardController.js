const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const SalesOrder = require('../models/SalesOrder');
const PurchaseOrder = require('../models/PurchaseOrder');
const Invoice = require('../models/Invoice');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/dashboard/stats
 */
const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalProducts,
    lowStockProducts,
    totalCustomers,
    totalSuppliers,
    totalSalesOrders,
    totalPurchaseOrders,
    salesOrders,
    purchaseOrders,
    invoices,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.find({ $expr: { $lte: ['$stock', '$reorderLevel'] } })
      .sort({ stock: 1 })
      .limit(10),
    Customer.countDocuments(),
    Supplier.countDocuments(),
    SalesOrder.countDocuments(),
    PurchaseOrder.countDocuments(),
    SalesOrder.find({ status: { $ne: 'Cancelled' } })
      .populate('customer', 'name')
      .sort({ createdAt: -1 }),
    PurchaseOrder.find({ status: { $ne: 'Cancelled' } }).sort({ createdAt: -1 }),
    Invoice.find().populate('customer', 'name').sort({ createdAt: -1 }),
  ]);

  const totalRevenue = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const paidRevenue = invoices
    .filter((inv) => inv.status === 'Paid')
    .reduce((sum, inv) => sum + inv.totalAmount, 0);
  const unpaidInvoicesCount = invoices.filter((inv) => inv.status !== 'Paid').length;

  // Group last 6 months for Sales vs Purchase chart
  const monthLabels = [];
  const salesByMonth = {};
  const purchasesByMonth = {};
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    monthLabels.push(key);
    salesByMonth[key] = 0;
    purchasesByMonth[key] = 0;
  }

  salesOrders.forEach((so) => {
    const key = new Date(so.createdAt).toLocaleString('en-US', { month: 'short', year: 'numeric' });
    if (salesByMonth[key] !== undefined) salesByMonth[key] += so.totalPrice;
  });
  purchaseOrders.forEach((po) => {
    const key = new Date(po.createdAt).toLocaleString('en-US', { month: 'short', year: 'numeric' });
    if (purchasesByMonth[key] !== undefined) purchasesByMonth[key] += po.totalCost;
  });

  // Order status breakdown
  const statusMap = {};
  salesOrders.forEach((so) => {
    statusMap[so.status] = (statusMap[so.status] || 0) + 1;
  });

  res.json({
    success: true,
    data: {
      kpis: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        paidRevenue: Math.round(paidRevenue * 100) / 100,
        totalProducts,
        lowStockCount: lowStockProducts.length,
        totalCustomers,
        totalSuppliers,
        totalSalesOrders,
        totalPurchaseOrders,
        unpaidInvoicesCount,
      },
      charts: {
        monthly: {
          labels: monthLabels,
          sales: monthLabels.map((m) => Math.round(salesByMonth[m] * 100) / 100),
          purchases: monthLabels.map((m) => Math.round(purchasesByMonth[m] * 100) / 100),
        },
        salesOrderStatus: {
          labels: Object.keys(statusMap),
          counts: Object.values(statusMap),
        },
      },
      lowStockProducts,
      recentSalesOrders: salesOrders.slice(0, 5),
      recentInvoices: invoices.slice(0, 5),
    },
  });
});

module.exports = { getDashboardStats };
