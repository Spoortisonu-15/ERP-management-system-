const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ERP Management System API (MERN)',
      version: '1.0.0',
      description:
        'Full-stack ERP REST API supporting JWT Authentication, Role-Based Access Control (Admin, Sales, Purchase, Inventory), Products, Customers, Suppliers, Sales Orders, Purchase Orders, GRNs, and Invoices.',
    },
    servers: [{ url: 'http://localhost:5000', description: 'Local Development Server' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      '/api/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register a new user',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'email', 'password'],
                  properties: {
                    name: { type: 'string' },
                    email: { type: 'string' },
                    password: { type: 'string' },
                    role: { type: 'string', enum: ['Admin', 'Sales', 'Purchase', 'Inventory'] },
                  },
                },
              },
            },
          },
          responses: { 201: { description: 'User registered' } },
        },
      },
      '/api/login': {
        post: {
          tags: ['Auth'],
          summary: 'Authenticate user and return JWT',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string' },
                    password: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Authenticated' } },
        },
      },
      '/api/users': {
        get: {
          tags: ['Users'],
          summary: 'List all users (Admin only)',
          parameters: [
            { in: 'query', name: 'page', schema: { type: 'integer' } },
            { in: 'query', name: 'search', schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'Paginated user list' } },
        },
      },
      '/api/products': {
        get: {
          tags: ['Products'],
          summary: 'Get paginated products',
          parameters: [
            { in: 'query', name: 'page', schema: { type: 'integer' } },
            { in: 'query', name: 'search', schema: { type: 'string' } },
            { in: 'query', name: 'lowStock', schema: { type: 'boolean' } },
          ],
          responses: { 200: { description: 'Product list' } },
        },
        post: { tags: ['Products'], summary: 'Create product', responses: { 201: { description: 'Created' } } },
      },
      '/api/products/{id}': {
        put: {
          tags: ['Products'],
          summary: 'Update product',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Updated' } },
        },
        delete: {
          tags: ['Products'],
          summary: 'Delete product',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Deleted' } },
        },
      },
      '/api/customers': {
        get: { tags: ['Customers'], summary: 'Get paginated customers', responses: { 200: { description: 'Customer list' } } },
        post: { tags: ['Customers'], summary: 'Create customer', responses: { 201: { description: 'Created' } } },
      },
      '/api/suppliers': {
        get: { tags: ['Suppliers'], summary: 'Get paginated suppliers', responses: { 200: { description: 'Supplier list' } } },
        post: { tags: ['Suppliers'], summary: 'Create supplier', responses: { 201: { description: 'Created' } } },
      },
      '/api/sales-orders': {
        get: { tags: ['Sales Orders'], summary: 'Get paginated sales orders', responses: { 200: { description: 'Sales orders' } } },
        post: { tags: ['Sales Orders'], summary: 'Create sales order', responses: { 201: { description: 'Created' } } },
      },
      '/api/purchase-orders': {
        get: { tags: ['Purchase Orders'], summary: 'Get paginated purchase orders', responses: { 200: { description: 'Purchase orders' } } },
        post: { tags: ['Purchase Orders'], summary: 'Create purchase order', responses: { 201: { description: 'Created' } } },
      },
      '/api/grn': {
        get: { tags: ['GRN'], summary: 'Get Goods Receipt Notes', responses: { 200: { description: 'GRN list' } } },
        post: { tags: ['GRN'], summary: 'Create GRN linked to Purchase Order and update stock', responses: { 201: { description: 'GRN recorded' } } },
      },
      '/api/invoices': {
        get: { tags: ['Invoices'], summary: 'Get all invoices', responses: { 200: { description: 'Invoices list' } } },
        post: { tags: ['Invoices'], summary: 'Generate invoice from Sales Order', responses: { 201: { description: 'Invoice generated' } } },
      },
      '/api/invoices/{id}': {
        get: {
          tags: ['Invoices'],
          summary: 'Get invoice by ID',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Invoice detail' } },
        },
      },
      '/api/dashboard/stats': {
        get: { tags: ['Dashboard'], summary: 'Get ERP analytics & KPIs', responses: { 200: { description: 'Stats object' } } },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
