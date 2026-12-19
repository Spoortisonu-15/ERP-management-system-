require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const SalesOrder = require('../models/SalesOrder');
const PurchaseOrder = require('../models/PurchaseOrder');
const GRN = require('../models/GRN');
const Invoice = require('../models/Invoice');

const seedDatabase = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Customer.deleteMany({}),
    Supplier.deleteMany({}),
    SalesOrder.deleteMany({}),
    PurchaseOrder.deleteMany({}),
    GRN.deleteMany({}),
    Invoice.deleteMany({}),
  ]);

  // 1. Users (all roles)
  const users = await User.create([
    { name: 'Alex Morgan', email: 'admin@erp.com', password: 'password123', role: 'Admin' },
    { name: 'Sarah Jenkins', email: 'sales@erp.com', password: 'password123', role: 'Sales' },
    { name: 'David Chen', email: 'purchase@erp.com', password: 'password123', role: 'Purchase' },
    { name: 'Priya Patel', email: 'inventory@erp.com', password: 'password123', role: 'Inventory' },
  ]);
  const adminUser = users[0];

  // 2. Products (including low stock items)
  const products = await Product.create([
    { title: 'Industrial Barcode Scanner', SKU: 'SKU-1001', category: 'Hardware', price: 145.0, stock: 42, reorderLevel: 15, unit: 'pcs' },
    { title: 'Thermal Receipt Printer Pro', SKU: 'SKU-1002', category: 'Hardware', price: 220.0, stock: 8, reorderLevel: 12, unit: 'pcs' },
    { title: 'Wireless Inventory Terminal', SKU: 'SKU-1003', category: 'Electronics', price: 480.0, stock: 19, reorderLevel: 10, unit: 'pcs' },
    { title: 'Heavy Duty Pallet Wrap (Roll)', SKU: 'SKU-1004', category: 'Packaging', price: 28.5, stock: 110, reorderLevel: 30, unit: 'rolls' },
    { title: 'Shipping Label Pack (1000ct)', SKU: 'SKU-1005', category: 'Packaging', price: 18.0, stock: 12, reorderLevel: 25, unit: 'packs' },
    { title: 'Ergonomic Warehouse Scanner Stand', SKU: 'SKU-1006', category: 'Accessories', price: 39.0, stock: 34, reorderLevel: 10, unit: 'pcs' },
    { title: 'RFID Smart Tag Bundle (500ct)', SKU: 'SKU-1007', category: 'Electronics', price: 95.0, stock: 6, reorderLevel: 15, unit: 'boxes' },
    { title: 'Automated Weigh Scale 150kg', SKU: 'SKU-1008', category: 'Equipment', price: 360.0, stock: 14, reorderLevel: 5, unit: 'pcs' },
  ]);

  // 3. Customers
  const customers = await Customer.create([
    { name: 'Apex Retail Group', contact: '+1-555-201-4400', email: 'procurement@apexretail.com', company: 'Apex Retail Inc.', address: '450 Market St, San Francisco, CA' },
    { name: 'Horizon Logistics Ltd.', contact: '+1-555-309-8812', email: 'orders@horizonlogistics.com', company: 'Horizon Logistics', address: '890 Harbor Blvd, Seattle, WA' },
    { name: 'Summit Pharmacy Chain', contact: '+1-555-742-1190', email: 'supply@summitpharma.com', company: 'Summit Healthcare', address: '1200 Oakridge Ave, Austin, TX' },
    { name: 'Metro Supermarkets', contact: '+1-555-618-9034', email: 'ops@metrosuper.com', company: 'Metro Stores LLC', address: '75 Commerce Way, Chicago, IL' },
  ]);

  // 4. Suppliers
  const suppliers = await Supplier.create([
    { name: 'TechCore Manufacturing', contact: '+1-800-555-1201', email: 'sales@techcoremfg.com', company: 'TechCore Corp', address: '2100 Silicon Pkwy, San Jose, CA' },
    { name: 'Global Pack Solutions', contact: '+1-800-555-3349', email: 'dispatch@globalpack.com', company: 'Global Pack Ltd', address: '540 Industrial Dr, Dallas, TX' },
    { name: 'Precision Sensors Co.', contact: '+1-800-555-7822', email: 'orders@precisionsensors.io', company: 'Precision Sensors', address: '310 Tech Park, Boston, MA' },
  ]);

  // Helper for past month dates so Dashboard chart looks realistic
  const monthsAgo = (n) => {
    const d = new Date();
    d.setMonth(d.getMonth() - n);
    return d;
  };

  // 5. Sales Orders
  const so1 = await SalesOrder.create({
    orderNumber: 'SO-1001',
    customer: customers[0]._id,
    products: [
      { product: products[0]._id, quantity: 10, unitPrice: products[0].price },
      { product: products[3]._id, quantity: 20, unitPrice: products[3].price },
    ],
    status: 'Delivered',
    totalPrice: 10 * products[0].price + 20 * products[3].price,
    createdBy: adminUser._id,
    createdAt: monthsAgo(3),
  });

  const so2 = await SalesOrder.create({
    orderNumber: 'SO-1002',
    customer: customers[1]._id,
    products: [
      { product: products[2]._id, quantity: 5, unitPrice: products[2].price },
      { product: products[7]._id, quantity: 2, unitPrice: products[7].price },
    ],
    status: 'Shipped',
    totalPrice: 5 * products[2].price + 2 * products[7].price,
    createdBy: adminUser._id,
    createdAt: monthsAgo(2),
  });

  const so3 = await SalesOrder.create({
    orderNumber: 'SO-1003',
    customer: customers[2]._id,
    products: [
      { product: products[1]._id, quantity: 4, unitPrice: products[1].price },
      { product: products[5]._id, quantity: 6, unitPrice: products[5].price },
    ],
    status: 'Confirmed',
    totalPrice: 4 * products[1].price + 6 * products[5].price,
    createdBy: adminUser._id,
    createdAt: monthsAgo(1),
  });

  const so4 = await SalesOrder.create({
    orderNumber: 'SO-1004',
    customer: customers[3]._id,
    products: [
      { product: products[0]._id, quantity: 8, unitPrice: products[0].price },
      { product: products[4]._id, quantity: 15, unitPrice: products[4].price },
    ],
    status: 'Pending',
    totalPrice: 8 * products[0].price + 15 * products[4].price,
    createdBy: adminUser._id,
    createdAt: new Date(),
  });

  // 6. Purchase Orders
  const po1 = await PurchaseOrder.create({
    orderNumber: 'PO-1001',
    supplier: suppliers[0]._id,
    products: [
      { product: products[0]._id, quantity: 25, unitCost: 105, receivedQuantity: 25 },
      { product: products[1]._id, quantity: 15, unitCost: 165, receivedQuantity: 15 },
    ],
    status: 'Received',
    totalCost: 25 * 105 + 15 * 165,
    createdBy: adminUser._id,
    createdAt: monthsAgo(2),
  });

  await PurchaseOrder.create({
    orderNumber: 'PO-1002',
    supplier: suppliers[1]._id,
    products: [
      { product: products[3]._id, quantity: 50, unitCost: 19, receivedQuantity: 0 },
      { product: products[4]._id, quantity: 40, unitCost: 12, receivedQuantity: 0 },
    ],
    status: 'Approved',
    totalCost: 50 * 19 + 40 * 12,
    expectedDate: new Date(Date.now() + 7 * 86400000),
    createdBy: adminUser._id,
    createdAt: monthsAgo(1),
  });

  await PurchaseOrder.create({
    orderNumber: 'PO-1003',
    supplier: suppliers[2]._id,
    products: [
      { product: products[6]._id, quantity: 30, unitCost: 65, receivedQuantity: 0 },
    ],
    status: 'Pending',
    totalCost: 30 * 65,
    expectedDate: new Date(Date.now() + 10 * 86400000),
    createdBy: adminUser._id,
    createdAt: new Date(),
  });

  // 7. GRN
  await GRN.create({
    grnNumber: 'GRN-1001',
    purchaseOrder: po1._id,
    receivedItems: [
      { product: products[0]._id, quantityOrdered: 25, quantityReceived: 25 },
      { product: products[1]._id, quantityOrdered: 15, quantityReceived: 15 },
    ],
    warehouseLocation: 'Main Warehouse - Bay A',
    notes: 'All items inspected and received in good condition.',
    receivedBy: adminUser._id,
  });

  // 8. Invoices
  await Invoice.create([
    {
      invoiceNumber: 'INV-1001',
      salesOrder: so1._id,
      customer: customers[0]._id,
      subtotal: so1.totalPrice,
      taxRate: 10,
      taxAmount: Math.round(so1.totalPrice * 0.1 * 100) / 100,
      totalAmount: Math.round(so1.totalPrice * 1.1 * 100) / 100,
      status: 'Paid',
      dueDate: new Date(Date.now() - 10 * 86400000),
      createdBy: adminUser._id,
    },
    {
      invoiceNumber: 'INV-1002',
      salesOrder: so2._id,
      customer: customers[1]._id,
      subtotal: so2.totalPrice,
      taxRate: 10,
      taxAmount: Math.round(so2.totalPrice * 0.1 * 100) / 100,
      totalAmount: Math.round(so2.totalPrice * 1.1 * 100) / 100,
      status: 'Unpaid',
      dueDate: new Date(Date.now() + 20 * 86400000),
      createdBy: adminUser._id,
    },
  ]);

  console.log('Seed completed successfully! Demo credentials:');
  console.log('  Admin:     admin@erp.com / password123');
  console.log('  Sales:     sales@erp.com / password123');
  console.log('  Purchase:  purchase@erp.com / password123');
  console.log('  Inventory: inventory@erp.com / password123');

  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
