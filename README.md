# Fresh Mart – Modern MERN Stack Grocery Delivery Platform

Fresh Mart is a full-stack e-commerce web application developed using the **MERN Stack** (MongoDB, Express.js, React.js, Node.js) with Tailwind CSS. It supports three distinct user roles (Visitor, Customer, Administrator) with end-to-end shopping, real-time inventory management, complete user account management (including account blocking/unblocking), and an interactive single-admin dashboard.

---

## 1. Technology Stack

- **Frontend**: React 19, React Router v7, Tailwind CSS, React Hot Toast
- **Backend**: Node.js, Express.js, JSON Web Tokens (JWT), Bcrypt.js
- **Database**: MongoDB with Mongoose ODM
- **Bundler & Tooling**: Vite, Oxlint

---

## 2. System Architecture & Role-Based Access Control

Fresh Mart implements strict three-role access control:

| Role | Permissions & Capabilities |
|---|---|
| **Visitor (Guest)** | Can browse the homepage, view categories, filter and search products, view product details. Cannot add items to cart, checkout, or view orders without logging in. Clicking *Add to Cart* presents an authentication modal. |
| **User (Customer)** | Can register with unique User ID and Email, log in, manage delivery addresses, add products to cart, adjust quantities, place Cash on Delivery (COD) orders, cancel items, and track order history. |
| **Administrator** | Accesses the dedicated Admin Panel (`/admin/login`). Can manage products (CRUD), categories (CRUD), orders (status updates & stock tracking), and users (view, block, unblock, delete). |

---

## 3. Core Features

### A. Unique User Registration & Authentication
- Every user is assigned a unique `userId` (custom user-entered or auto-generated `USR_...`).
- Both `userId` and `email` enforce unique constraints in MongoDB and validation on both frontend and backend.
- Duplicate checks display clear notifications:
  - `"This User ID is already registered. Please use another User ID."`
  - `"User already registered. Please log in."`
- Passwords are encrypted using **bcrypt** (10 salt rounds).

### B. Admin User Management & Immediate Access Restriction for Blocked Users
- **View Users**: Displays all registered customer accounts in a clean table showing User ID, Full Name, Email, Phone, Registration Date, and Account Status.
- **Block / Unblock Users**:
  - The administrator can block any customer account directly from the table.
  - **Immediate Access Restriction**: The `authUser` backend middleware verifies current account status against MongoDB on every protected request. If an active session belongs to a blocked account, the session is invalidated immediately (HTTP 403 Forbidden).
  - On the frontend, blocked users are automatically logged out, redirected to login, and presented with:
    > *"Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance."*
  - Blocked users cannot log in, add items to cart, checkout, or access protected user pages.
  - Unblocking restores account access for future logins.
- **Delete Users**: Permanently removes the selected user record from MongoDB after confirmation while **preserving order history**.

### C. Secure Admin Authentication & Entry Protection
- **Always Asks Credentials on Opening**: Navigating to or clicking Admin Panel (`/admin/login`, `/admin`) always presents the login screen. It never automatically opens the Admin Dashboard using previously saved credentials.
- **In-Memory Auth Only**: Admin tokens are strictly stored in active React memory—never written to or restored from `localStorage` or `sessionStorage`.
- **Server-Side Session Revocation**: Every admin login generates a unique `activeSessionId` saved to MongoDB. On exit or logout, `POST /api/admin/logout` sets `activeSessionId = null`, immediately revoking the token across all protected backend APIs.
- Dedicated single admin model stored in dedicated `admins` collection with bcrypt password encryption.
- Direct access to `/admin` or `/admin/dashboard` without an active in-memory session immediately redirects to `/admin/login` (replacing history to prevent Back button re-entry).

### D. Shopping Cart & Inventory Management
- Real-time stock decrement upon order placement.
- Stock validation prevents ordering items exceeding available inventory.
- Automatic stock restoration if an order or individual item is cancelled.
- Item cancellation support: users can cancel single items from active orders.

---

## 4. Project Directory Structure

```text
Grocery-Delivery-app(new)/
├── client/                      # React Frontend Application
│   ├── public/                  # Public static assets & favicon
│   ├── src/
│   │   ├── assets/              # Bundled image assets & asset resolver helper
│   │   ├── components/          # Shared components (Navbar, Footer, Login modal, ProductCard)
│   │   │   └── seller/          # Admin/Seller auth & password management components
│   │   ├── context/             # AppContext (global state, auth, cart, API actions)
│   │   ├── pages/               # Customer pages (Home, AllProducts, ProductCategory, ProductDetails, Cart, AddAddress, MyOrder, UserAuth)
│   │   │   └── seller/          # Admin pages (Dashboard, ProductList, AddProduct, Orders, UserList, SellerLayout)
│   │   ├── App.jsx              # Client routing & role-based route guards
│   │   └── main.jsx             # React entry point
│   ├── package.json
│   └── vite.config.js
├── server/                      # Node.js / Express Backend
│   ├── config/                  # Database connection, initAdmin, initSeller
│   ├── controllers/             # adminController, userController, productController, categoryController, orderController, cartController
│   ├── middlewares/             # authUser, authAdmin, authSeller, optionalAuth
│   ├── models/                  # userModel, adminModel, productModel, categoryModel, orderModel, cartModel, sellerModel
│   ├── routes/                  # adminRoute, userRoute, productRoute, categoryRoute, orderRoute, cartRoute, sellerRoute
│   ├── scripts/                 # seedDatabase, seedAdmin
│   ├── .env                     # Server environment variables
│   ├── package.json
│   └── server.js                # Express app entry point
├── package.json                 # Root package orchestration
└── README.md
```

---

## 5. MongoDB Models & Schemas

### `User` (`server/models/userModel.js`)
- `userId`: `String` (unique, sparse, trimmed)
- `name`: `String` (required, trimmed)
- `email`: `String` (required, unique, lowercase, trimmed)
- `password`: `String` (bcrypt hash)
- `phone`: `String`
- `address`: `String`
- `role`: `String` (enum: `['user', 'seller', 'admin']`, default: `'user'`)
- `status`: `String` (enum: `['Active', 'Blocked']`, default: `'Active'`)
- `timestamps`: `true` (`createdAt`, `updatedAt`)

### `Admin` (`server/models/adminModel.js`)
- `adminId`: `String` (unique)
- `name`: `String` (default: `'Fresh Mart Admin'`)
- `email`: `String` (unique, required)
- `password`: `String` (bcrypt hash)
- `role`: `String` (default: `'admin'`)
- `mustChangePassword`: `Boolean`

### `Product` (`server/models/productModel.js`)
- `name`: `String` (required)
- `description`: `Array` / `String`
- `price`: `Number` (required)
- `offerPrice`: `Number`
- `image`: `Array` (image file paths / URLs)
- `category`: `String`
- `stock`: `Number` (default: 10)
- `inStock`: `Boolean` (default: true)
- `isAvailable`: `Boolean` (default: true)

### `Order` (`server/models/orderModel.js`)
- `user`: `ObjectId` / `String`
- `userName`: `String`
- `items`: `Array` of `{ product, name, image, price, quantity }`
- `address`: `Mixed` (formatted delivery address string/object)
- `phone`: `String`
- `subtotal`: `Number`
- `deliveryFee`: `Number` (Fixed ₹50)
- `totalAmount`: `Number`
- `paymentMethod`: `String` (`'COD'`)
- `paymentStatus`: `String` (`'Unpaid'` | `'Paid'`)
- `status`: `String` (`'Order Placed'`, `'Confirmed'`, `'Preparing'`, `'Out for Delivery'`, `'Delivered'`, `'Cancelled'`)

---

## 6. Key API Endpoints

### User & Authentication
- `POST /api/user/register`: Register a customer with `userId`, `name`, `email`, `password`.
- `POST /api/user/login`: Customer login (rejects blocked accounts).
- `GET /api/user/profile`: Fetches logged-in customer profile (requires `authUser`).
- `GET /api/user/verify`: Validates token and real-time account status.

### Admin & User Management
- `POST /api/admin/login`: Administrator login with credentials.
- `GET /api/admin/users`: Lists registered customer accounts.
- `POST /api/admin/users/block`: Blocks a user account `{ userId }`.
- `POST /api/admin/users/unblock`: Restores user account status to `'Active'` `{ userId }`.
- `POST /api/admin/users/delete`: Permanently deletes user account while preserving order history `{ userId }`.
- `GET /api/admin/dashboard-stats`: Live summary stats (Sales, Revenue, Orders, Stock health).
- `GET /api/admin/sales-charts`: Aggregated chart analytics for Top Selling Products & Monthly Revenue.

### Products, Categories & Orders
- `GET /api/product/list`: Public product catalog.
- `GET /api/category/list`: Public category listing.
- `POST /api/order/place`: Place a Cash on Delivery order (requires `authUser`).
- `GET /api/order/user-orders`: Customer order history with item thumbnails (requires `authUser`).
- `POST /api/order/cancel-item`: Cancel a specific product from an order (requires `authUser`).

---

## 7. Installation & Quick Start

### Prerequisites
- Node.js (v18.x or v20.x+)
- MongoDB (local service at `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)

### Setup Steps
1. **Install Dependencies**:
   ```bash
   # Install root dependencies
   npm install

   # Install client and server dependencies
   cd client && npm install
   cd ../server && npm install
   cd ..
   ```

2. **Configure Environment Variables**:
   Ensure `server/.env` contains:
   ```env
   PORT=5000
   LOCAL_MONGODB_URI=mongodb://127.0.0.1:27017/GroceryDeliveryDB
   JWT_SECRET=secret#text
   ADMIN_EMAIL=admin123@gmail.com
   ADMIN_INITIAL_PASSWORD=admin123
   ```

3. **Start the Application**:
   ```bash
   # Run both backend (port 5000) and frontend (port 5173) concurrently:
   npm run dev
   ```

4. **Access the Application**:
   - **Store (Visitor/Customer)**: [http://localhost:5173/](http://localhost:5173/)
   - **Admin Portal**: [http://localhost:5173/admin/login](http://localhost:5173/admin/login)
     - **Email**: `admin123@gmail.com`
     - **Password**: `admin123`





#   dry Fruit , Indian spices and masalas, Snacks & Biscuits, Oil & Ghee



