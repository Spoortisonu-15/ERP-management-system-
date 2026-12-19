# EnterpriseFlow — ERP Management System (MERN Stack)

A full-stack **Enterprise Resource Planning (ERP)** web application built with **MongoDB, Express.js, React, and Node.js**. Designed for mid-sized businesses to streamline **Products & Inventory**, **Customers & Suppliers**, **Sales & Purchase Orders**, **Goods Receipt Notes (GRN)**, **PDF Invoicing**, and **Role-Based Access Control (RBAC)**.

---

## Key Features

- **Authentication & RBAC:** Secure JWT authentication with `bcryptjs` password hashing and role-based permissions (`Admin`, `Sales`, `Purchase`, `Inventory`), including automatic 401 session-expiration handling.
- **Operations Dashboard:** Real-time KPI cards, interactive **Chart.js** visualizations (Monthly Sales vs. Purchases bar chart & Sales Order Status doughnut chart), low-stock restock watchlist, and recent invoices.
- **Inventory & Product Catalog:** Full CRUD with SKU uniqueness, low-stock threshold alerts, search, filter (`Low Stock Only`), pagination, and Formik + Yup validation.
- **Customer & Supplier Directory:** Searchable, paginated B2B directories with department-scoped write permissions.
- **Sales & Purchase Orders:** Multi-item order builder with live total calculation, stock availability validation on Sales Orders, automatic stock deduction/restoration, and status workflows.
- **Goods Receipt Notes (GRN):** Receive shipments against open Purchase Orders; automatically increments product stock and updates PO status (`Partially Received` / `Received`).
- **Invoicing & PDF Export:** Generate tax invoices directly from Sales Orders, preview formatted invoices, mark invoices as Paid, and export PDF invoices via **jsPDF + jspdf-autotable**.
- **Admin User Management:** Admin-only panel to search users, update department roles, toggle active status, and manage accounts.
- **API Documentation:** Interactive **Swagger UI** (`/api-docs`) and included **Postman Collection** ([postman_collection.json](./postman_collection.json)).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router v6, Redux Toolkit, Material-UI (MUI v6), Axios, Chart.js (`react-chartjs-2`), Formik + Yup, `react-toastify`, `jspdf` + `jspdf-autotable` |
| **Backend** | Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `morgan`, `swagger-ui-express`, `swagger-jsdoc` |
| **Database** | MongoDB |
| **Testing** | Jest + Supertest + `mongodb-memory-server` (Backend), Jest + React Testing Library (Frontend) |
| **Deployment** | Vercel (Frontend), Render (Backend) |

---

## Repository Structure

```text
erp-management-system/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB connection & Swagger OpenAPI spec
│   │   ├── controllers/     # Modular route controllers
│   │   ├── middleware/      # JWT auth, RBAC, validation, central error handler
│   │   ├── models/          # Mongoose schemas (User, Product, Customer, Supplier, SO, PO, GRN, Invoice)
│   │   ├── routes/          # Express REST API routes
│   │   ├── seed/            # Sample ERP dataset seeder
│   │   ├── utils/           # Pagination & asyncHandler utilities
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/               # Jest + Supertest integration tests
│   ├── .env.example
│   ├── jest.config.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios instance with JWT & 401 interceptors
│   │   ├── components/      # Layout, ProtectedRoute, DataTable, PartyDirectory, OrderFormDialog
│   │   ├── pages/           # Dashboard, Products, Customers, Suppliers, Orders, GRN, Invoices, Admin, Auth
│   │   ├── store/           # Redux Toolkit store (authSlice, uiSlice)
│   │   ├── utils/           # jsPDF invoice generator
│   │   └── __tests__/       # Jest + React Testing Library tests
│   ├── vercel.json
│   ├── vite.config.js
│   └── package.json
├── postman_collection.json
├── render.yaml
├── .gitignore
└── README.md
```

---

## Local Setup

### Prerequisites
- **Node.js** v18+ (tested with v22)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Backend Setup
```bash
cd backend
cp .env.example .env       # Configure MONGO_URI and JWT_SECRET
npm install
npm run seed               # Seeds demo users, products, orders, GRNs, and invoices
npm run dev                # Starts API on http://localhost:5000
```
- **Swagger UI Docs:** `http://localhost:5000/api-docs`
- **Health Check:** `http://localhost:5000/api/health`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev                # Starts Vite app on http://localhost:5173
```

### Demo Login Credentials (after `npm run seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@erp.com` | `password123` |
| **Sales** | `sales@erp.com` | `password123` |
| **Purchase** | `purchase@erp.com` | `password123` |
| **Inventory** | `inventory@erp.com` | `password123` |

---

## REST API Overview

| Module | Endpoints |
| :--- | :--- |
| **Auth & Users** | `POST /api/register`, `POST /api/login`, `GET /api/auth/me`, `GET / PUT / DELETE /api/users` (Admin) |
| **Products** | `GET / POST /api/products`, `GET / PUT / DELETE /api/products/:id` |
| **Customers** | `GET / POST /api/customers`, `GET / PUT / DELETE /api/customers/:id` |
| **Suppliers** | `GET / POST /api/suppliers`, `GET / PUT / DELETE /api/suppliers/:id` |
| **Sales Orders** | `GET / POST /api/sales-orders`, `GET / PUT /api/sales-orders/:id` |
| **Purchase Orders** | `GET / POST /api/purchase-orders`, `GET / PUT /api/purchase-orders/:id` |
| **GRN** | `GET / POST /api/grn` |
| **Invoices** | `GET / POST /api/invoices`, `GET /api/invoices/:id`, `PATCH /api/invoices/:id/status` |
| **Dashboard** | `GET /api/dashboard/stats` |

All list endpoints support `?page=`, `?limit=`, and `?search=` query parameters.

---

## Running Tests

```bash
# Backend integration tests (Jest + Supertest + mongodb-memory-server)
cd backend
npm test

# Frontend component tests (Jest + React Testing Library)
cd frontend
npm test
```

---

## Deployment (Vercel + Render)

- **Backend (Render):** Connect the repository using [render.yaml](./render.yaml) (`rootDir: backend`) and set `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` environment variables.
- **Frontend (Vercel):** Deploy the `frontend/` directory ([vercel.json](./frontend/vercel.json) handles SPA routing) and set `VITE_API_URL=https://<your-backend-url>/api`.
