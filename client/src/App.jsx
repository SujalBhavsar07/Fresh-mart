import React, { useEffect } from "react";
import { Route, Routes, useLocation, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Context
import { useAppContext } from "./context/AppContext";

// Components
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Login from "./components/Login";
import SellerLogin from "./components/seller/SellerLogin";
import SellerForgotPassword from "./components/seller/SellerForgotPassword";
import SellerResetPassword from "./components/seller/SellerResetPassword";

// User Pages
import UserAuth from "./pages/UserAuth";
import Home from "./pages/Home";
import AllProducts from "./pages/AllProducts";
import ProductCategory from "./pages/ProductCategory";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import AddAdress from "./pages/AddAdress";
import MyOrder from "./pages/MyOrder";

// Admin / Seller Pages
import SellerLayout from "./pages/seller/SellerLayout";
import Dashboard from "./pages/seller/Dashboard";
import CategoryList from "./pages/seller/CategoryList";
import AddProduct from "./pages/seller/AddProduct";
import ProductList from "./pages/seller/ProductList";
import Orders from "./pages/seller/Orders";
import UserList from "./pages/seller/UserList";

// Helper component to reset scroll on route change
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

// Strict User Protected Route (Requires customer login, redirects visitors to /login)
const UserProtectedRoute = ({ children }) => {
  const { token, user } = useAppContext();
  const location = useLocation();

  // If user is blocked, immediately redirect to login
  if (user && user.status === "Blocked") {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If normal user is not logged in, redirect to login page with referral location
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

// User Auth Redirect Route: If user is already authenticated, redirect to /
const UserAuthRedirectRoute = ({ mode = "login" }) => {
  const { token } = useAppContext();

  if (token) {
    return <Navigate to="/" replace />;
  }

  return <UserAuth initialMode={mode} />;
};

// Strict Admin Protected Route Guard (Requires fresh, active in-memory admin authentication)
const AdminProtectedRoute = ({ children }) => {
  const { sellerToken } = useAppContext();
  const location = useLocation();

  // Whenever sellerToken is not present in active memory, require admin email & password
  if (!sellerToken) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children;
};

const App = () => {
  const location = useLocation();
  const isSellerPath = location.pathname.startsWith("/seller") || location.pathname.startsWith("/admin");
  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";
  const { showUserLogin } = useAppContext();

  return (
    <div className="min-h-screen text-gray-700 bg-white flex flex-col justify-between">
      <ScrollToTop />
      
      <div>
        {/* Navbar: Rendered for Visitors and Users across store pages */}
        {!isSellerPath && !isAuthPage && <Navbar />}

        {/* Login / Register Modal Popup (Triggered when visitor clicks "Add to Cart") */}
        {showUserLogin && <Login />}

        {/* Global Toast Notifications */}
        <Toaster position="top-right" />

        {/* Main Route Content */}
        <main className={isSellerPath || isAuthPage ? "" : "px-6 md:px-16 lg:px-24 xl:px-32 py-4"}>
          <Routes>
            {/* 1. Public Visitor Routes (Browsing without login) */}
            <Route path="/" element={<Home />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/products" element={<AllProducts />} />
            <Route path="/products/:category" element={<ProductCategory />} />
            <Route path="/products/:category/:id" element={<ProductDetails />} />
            <Route path="/product/:id" element={<ProductDetails />} />

            {/* 2. Standalone User Auth Pages */}
            <Route path="/login" element={<UserAuthRedirectRoute mode="login" />} />
            <Route path="/register" element={<UserAuthRedirectRoute mode="register" />} />

            {/* 3. Protected User Shopping Routes (Login required) */}
            <Route path="/cart" element={<UserProtectedRoute><Cart /></UserProtectedRoute>} />
            <Route path="/add-address" element={<UserProtectedRoute><AddAdress /></UserProtectedRoute>} />
            <Route path="/my-orders" element={<UserProtectedRoute><MyOrder /></UserProtectedRoute>} />
            <Route path="/profile" element={<UserProtectedRoute><MyOrder /></UserProtectedRoute>} />

            {/* 4. Admin Authentication Routes (Always displays Login, never auto-redirects) */}
            <Route 
              path="/admin/login" 
              element={<SellerLogin />} 
            />
            <Route 
              path="/admin-login" 
              element={<Navigate to="/admin/login" replace />} 
            />
            <Route 
              path="/seller-login" 
              element={<Navigate to="/admin/login" replace />} 
            />
            <Route 
              path="/seller-register" 
              element={<Navigate to="/admin/login" replace />} 
            />
            <Route 
              path="/admin-register" 
              element={<Navigate to="/admin/login" replace />} 
            />
            <Route 
              path="/seller-forgot-password" 
              element={<SellerForgotPassword />} 
            />
            <Route 
              path="/seller-reset-password/:token" 
              element={<SellerResetPassword />} 
            />

            {/* 5. Protected Admin Dashboard & Management Routes */}
            <Route
              path="/admin"
              element={<AdminProtectedRoute><SellerLayout /></AdminProtectedRoute>}
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="categories" element={<CategoryList />} />
              <Route path="category-list" element={<CategoryList />} />
              <Route path="products" element={<ProductList />} />
              <Route path="product-list" element={<ProductList />} />
              <Route path="add-product" element={<AddProduct />} />
              <Route path="users" element={<UserList />} />
              <Route path="orders" element={<Orders />} />
            </Route>

            {/* Aliases for /seller paths */}
            <Route path="/seller" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/seller/dashboard" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/seller/*" element={<Navigate to="/admin/dashboard" replace />} />

            {/* Fallback Route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {/* Footer: Rendered on public and user pages */}
      {!isSellerPath && !isAuthPage && <Footer />}
    </div>
  );
};

export default App;
