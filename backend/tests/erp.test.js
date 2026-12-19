const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');

let mongoServer;
let adminToken;
let salesToken;
let productId;
let customerId;
let supplierId;
let salesOrderId;
let purchaseOrderId;
let invoiceId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('ERP Management System API Integration Tests', () => {
  test('Health check responds with 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('Registers first user as Admin and second user as Sales', async () => {
    const adminRes = await request(app).post('/api/register').send({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'password123',
      role: 'Admin',
    });
    expect(adminRes.statusCode).toBe(201);
    expect(adminRes.body.user.role).toBe('Admin');
    adminToken = adminRes.body.token;

    const salesRes = await request(app).post('/api/register').send({
      name: 'Sales User',
      email: 'sales@test.com',
      password: 'password123',
      role: 'Sales',
    });
    expect(salesRes.statusCode).toBe(201);
    expect(salesRes.body.user.role).toBe('Sales');
    salesToken = salesRes.body.token;
  });

  test('Enforces role-based access control on /api/users', async () => {
    const denied = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${salesToken}`);
    expect(denied.statusCode).toBe(403);

    const allowed = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowed.statusCode).toBe(200);
    expect(allowed.body.data.length).toBe(2);
  });

  test('CRUD operations and search/pagination on Products', async () => {
    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Barcode Scanner',
        SKU: 'TEST-001',
        price: 100,
        stock: 20,
        reorderLevel: 5,
      });
    expect(createRes.statusCode).toBe(201);
    productId = createRes.body.data._id;

    const listRes = await request(app)
      .get('/api/products?page=1&search=Barcode')
      .set('Authorization', `Bearer ${salesToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.pagination.total).toBe(1);

    const updateRes = await request(app)
      .put(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Barcode Scanner Pro',
        SKU: 'TEST-001',
        price: 120,
        stock: 20,
        reorderLevel: 5,
      });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.price).toBe(120);
  });

  test('Creates Customer and Supplier', async () => {
    const custRes = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        name: 'Acme Buyer',
        contact: '555-1234',
        address: '100 Main St',
      });
    expect(custRes.statusCode).toBe(201);
    customerId = custRes.body.data._id;

    const suppRes = await request(app)
      .post('/api/suppliers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Global Supply Co',
        contact: '555-5678',
        address: '200 Factory Rd',
      });
    expect(suppRes.statusCode).toBe(201);
    supplierId = suppRes.body.data._id;
  });

  test('Creates Sales Order and deducts product stock', async () => {
    const soRes = await request(app)
      .post('/api/sales-orders')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        customer: customerId,
        products: [{ product: productId, quantity: 5 }],
        status: 'Confirmed',
      });
    expect(soRes.statusCode).toBe(201);
    expect(soRes.body.data.totalPrice).toBe(600);
    salesOrderId = soRes.body.data._id;

    const prodCheck = await request(app)
      .get(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(prodCheck.body.data.stock).toBe(15);
  });

  test('Creates Purchase Order and records GRN to increase stock', async () => {
    const poRes = await request(app)
      .post('/api/purchase-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplier: supplierId,
        products: [{ product: productId, quantity: 10, unitCost: 80 }],
        status: 'Approved',
      });
    expect(poRes.statusCode).toBe(201);
    expect(poRes.body.data.totalCost).toBe(800);
    purchaseOrderId = poRes.body.data._id;

    const grnRes = await request(app)
      .post('/api/grn')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        purchaseOrder: purchaseOrderId,
        receivedItems: [{ product: productId, quantityReceived: 10 }],
        warehouseLocation: 'Dock 1',
      });
    expect(grnRes.statusCode).toBe(201);

    const prodCheck = await request(app)
      .get(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(prodCheck.body.data.stock).toBe(25);

    const poCheck = await request(app)
      .get(`/api/purchase-orders/${purchaseOrderId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(poCheck.body.data.status).toBe('Received');
  });

  test('Generates Invoice from Sales Order and retrieves by ID', async () => {
    const invRes = await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        salesOrder: salesOrderId,
        taxRate: 10,
      });
    expect(invRes.statusCode).toBe(201);
    expect(invRes.body.data.subtotal).toBe(600);
    expect(invRes.body.data.taxAmount).toBe(60);
    expect(invRes.body.data.totalAmount).toBe(660);
    invoiceId = invRes.body.data._id;

    const getRes = await request(app)
      .get(`/api/invoices/${invoiceId}`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.data.invoiceNumber).toMatch(/^INV-/);
  });

  test('Dashboard stats endpoint aggregates metrics', async () => {
    const statsRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.kpis.totalProducts).toBe(1);
    expect(statsRes.body.data.kpis.totalRevenue).toBe(660);
  });
});
