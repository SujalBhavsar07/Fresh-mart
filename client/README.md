# Fresh Mart – Frontend Client Application

The **Fresh Mart Client** is a modern, responsive single-page web application built with **React 19**, **Vite**, **Tailwind CSS**, and **React Router v7**. It interfaces with the Fresh Mart Express/MongoDB backend to deliver an e-commerce grocery shopping experience with strict role-based access control (Visitor, Customer, Administrator).

---

## 1. Frontend Architecture & Directory Structure

```text
client/
├── public/                  # Public assets, favicon, manifest
├── src/
│   ├── assets/              # Images, SVG icons, brand assets, assetResolver helper
│   ├── components/          # Reusable shared UI components
│   │   ├── Navbar.jsx       # Global responsive header with role-aware navigation & cart count
│   │   ├── Footer.jsx       # Footer with store information & navigation links
│   │   ├── Login.jsx        # Customer authentication modal (Add-to-cart interceptor)
│   │   ├── ProductCard.jsx  # Product card with price, stock, category, add-to-cart action
│   │   ├── MainBanner.jsx   # Hero promotional banners with responsive carousel
│   │   └── seller/          # Admin/Seller auth & password management components
│   │       ├── SellerLogin.jsx
│   │       ├── SellerRegister.jsx
│   │       ├── SellerResetPassword.jsx
│   │       └── SellerChangePasswordModal.jsx
│   ├── context/
│   │   └── AppContext.jsx   # Centralized state (user/admin auth, cart, catalog, orders)
│   ├── pages/               # Top-level route pages
│   │   ├── Home.jsx             # Landing page with banner, categories, bestsellers
│   │   ├── AllProducts.jsx      # Search, filter, and complete product catalog
│   │   ├── ProductCategory.jsx  # Category-filtered product list
│   │   ├── ProductDetails.jsx   # Single product view with details & inventory badge
│   │   ├── Cart.jsx             # Shopping cart, item quantities, order summary
│   │   ├── AddAddress.jsx       # Delivery address management & COD order checkout
│   │   ├── MyOrder.jsx          # Order history, delivery status, single-item cancellation
│   │   ├── UserAuth.jsx         # Standalone Customer Login & Registration page
│   │   └── seller/              # Protected Administrator pages
│   │       ├── Dashboard.jsx        # KPI summary cards & real-time sales charts
│   │       ├── ProductList.jsx      # Inventory table with stock alerts & delete action
│   │       ├── AddProduct.jsx       # Add new product form with category selector
│   │       ├── Orders.jsx           # Order management & order status update controls
│   │       ├── UserList.jsx         # User management (Search, Filter, Block, Unblock, Delete)
│   │       └── SellerLayout.jsx     # Admin panel sidebar layout & top bar
│   ├── App.jsx              # Application router & route guards
│   ├── main.jsx             # React DOM entry point
│   └── index.css            # Tailwind CSS directives & global styling
├── package.json
└── vite.config.js
```

---

## 2. Key Modules & State Management

### A. Global State (`AppContext.jsx`)
`AppContext` serves as the single source of truth for:
- **Authentication State**: Customer token (`token`), user profile (`user`), Admin/Seller token (`sellerToken`), and auth state checkers.
- **Cart & Catalog State**: Available products (`products`), categories (`categories`), cart items (`cartItems`), and subtotal calculations.
- **Automatic Session Verification & Invalidation**:
  - `loadUserProfile()` validates customer status on initial mount and page transitions.
  - If the backend returns `isBlocked: true` (HTTP 403), the context automatically wipes stored credentials, clears cart data, redirects to `/login`, and alerts the user.

### B. Route Protection (`App.jsx`)
- **`UserProtectedRoute`**: Restricts customer routes (`/cart`, `/add-address`, `/my-orders`) to authenticated, active customers. Automatically redirects blocked users or guests to `/login`.
- **`AdminProtectedRoute`**: Restricts admin routes (`/admin/*`) exclusively to authenticated administrators holding an active in-memory session token. Unauthenticated users or direct URL entries without active memory credentials are immediately redirected to `/admin/login`.
- **Admin Entry Protection**: Navigating to `/admin/login` always renders the login form. Persistent storage (`localStorage` / `sessionStorage`) is completely disabled for admin credentials to guarantee credentials must be provided on every entry. Exiting the panel or clicking the store logo immediately revokes the active session server-side.

---

## 3. UI & Styling Principles

- **Tailwind CSS**: Utility-first CSS ensuring fast rendering, consistent spacing, and zero stylesheet bloat.
- **Responsive Layout**: Designed for mobile phones, tablets, and desktop displays with responsive grid structures.
- **Accessibility & Feedback**: Toast notifications via `react-hot-toast` provide instant feedback for all user interactions.

---

## 4. Development & Production Scripts

```bash
# Install dependencies
npm install

# Start local development server with Vite (runs on http://localhost:5173)
npm run dev

# Run Oxlint code analysis
npm run lint

# Build optimized production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## 5. Environment Configuration

The frontend dynamically points to the backend using `VITE_BACKEND_URL`:

Create or verify `.env` in the `client/` directory:
```env
VITE_BACKEND_URL=http://localhost:5000
```
