/* oxlint-disable react/only-export-components */
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { dummyProducts, initialCategories } from "../assets/assets";

export const AppContext = createContext();

export const AppContextProvider = ({ children }) => {
  const backendUrl =
    import.meta.env.VITE_BACKEND_URL ||
    (typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
      ? "https://fresh-mart-1-iop0.onrender.com"
      : "http://localhost:5000");
  const currency = import.meta.env.VITE_CURRENCY || "₹";
  const navigate = useNavigate();

  // Customer Auth (persisted) vs Admin Auth (Strictly In-Memory Only, Never Persisted)
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    if (!savedUser || savedUser === "true" || savedUser === "false") return null;
    try {
      return JSON.parse(savedUser);
    } catch {
      return null;
    }
  });
  const [sellerToken, setSellerToken] = useState("");
  const [sellerInfo, setSellerInfo] = useState(null);
  const [isSeller, setIsSeller] = useState(false);

  // Security Enforcement: Clean any persistent admin storage to ensure admin credentials are asked every time
  useEffect(() => {
    localStorage.removeItem("sellerToken");
    localStorage.removeItem("sellerInfo");
    localStorage.removeItem("isSeller");
    sessionStorage.removeItem("sellerToken");
    sessionStorage.removeItem("sellerInfo");
    sessionStorage.removeItem("isSeller");
  }, []);

  const [showUserLogin, setShowUserLogin] = useState(false);
  const [loginModalMessage, setLoginModalMessage] = useState("");
  const [pendingCartItemId, setPendingCartItemId] = useState(null);
  const [products, setProducts] = useState(dummyProducts || []);
  const [categories, setCategories] = useState(initialCategories || []);
  const [searchQuery, setSearchQuery] = useState("");

  const [cartItems, setCartItems] = useState(() => {
    const savedCart = localStorage.getItem("cartItems");
    if (!savedCart) return {};
    try {
      return JSON.parse(savedCart);
    } catch {
      return {};
    }
  });

  // Sync state changes with localStorage
  useEffect(() => {
    localStorage.setItem("cartItems", JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("user");
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
  }, [token]);

  // Fetch Products from Backend API (MongoDB is single source of truth)
  const fetchProducts = useCallback(async () => {
    try {
      const response = await fetch(`${backendUrl}/api/product/list`);
      const data = await response.json();

      if (data.success && Array.isArray(data.products) && data.products.length > 0) {
        setProducts(data.products);
      }
    } catch (err) {
      console.warn("Notice fetching products from server:", err?.message);
    }
  }, [backendUrl]);

  // Fetch Categories from Backend API (MongoDB is single source of truth)
  const fetchCategories = useCallback(async () => {
    try {
      const response = await fetch(`${backendUrl}/api/category/list`);
      const data = await response.json();

      if (data.success && Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
    } catch (err) {
      console.warn("Notice fetching categories from server:", err?.message);
    }
  }, [backendUrl]);

  // Fetch Cart Data from API if token exists
  const getUserCart = useCallback(async (authToken) => {
    if (!authToken) {
      setCartItems({});
      localStorage.removeItem("cartItems");
      return;
    }
    try {
      const response = await fetch(`${backendUrl}/api/cart/get`, {
        headers: { token: authToken },
      });
      const data = await response.json();
      if (data.success && data.cartData) {
        setCartItems(data.cartData);
      } else if (!data.success && response.status === 401) {
        setToken("");
        setUser(null);
        setCartItems({});
        localStorage.removeItem("cartItems");
      }
    } catch {
      console.warn("Could not fetch cart from server:", error.message);
    }
  }, [backendUrl]);

  // User Profile Verification on load
  const loadUserProfile = useCallback(async (authToken) => {
    if (!authToken) return;
    try {
      const response = await fetch(`${backendUrl}/api/user/profile`, {
        headers: { token: authToken },
      });
      const data = await response.json();
      if (data.success && data.user) {
        if (data.user.status === "Blocked") {
          setToken("");
          setUser(null);
          setCartItems({});
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          localStorage.removeItem("cartItems");
          toast.error(
            "Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance."
          );
          return;
        }
        setUser(data.user);
      } else {
        if (data.isBlocked || data.message?.toLowerCase().includes("blocked")) {
          toast.error(
            data.message ||
            "Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance."
          );
        }
        setToken("");
        setUser(null);
        setCartItems({});
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("cartItems");
      }
    } catch (e) {
      console.warn("Profile load check failed:", e.message);
    }
  }, [backendUrl]);

  // Admin Session Verification on demand (Verifies memory token and active session in MongoDB)
  const verifySellerAuth = useCallback(async () => {
    if (!sellerToken) {
      setIsSeller(false);
      setSellerInfo(null);
      return false;
    }
    try {
      const response = await fetch(`${backendUrl}/api/admin/verify`, {
        headers: { token: sellerToken },
      });
      const data = await response.json();
      if (data.success && data.admin) {
        setIsSeller(true);
        setSellerInfo(data.admin);
        return true;
      } else {
        setSellerToken("");
        setIsSeller(false);
        setSellerInfo(null);
        return false;
      }
    } catch {
      setSellerToken("");
      setIsSeller(false);
      setSellerInfo(null);
      return false;
    }
  }, [backendUrl, sellerToken]);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    if (token) {
      loadUserProfile(token);
      getUserCart(token);
    } else {
      setCartItems({});
      localStorage.removeItem("cartItems");
    }
  }, [fetchProducts, fetchCategories, token, getUserCart, loadUserProfile]);

  // User Login Action (SELECT ONLY - verifies credentials without database insertion)
  const loginUserAction = async (email, password) => {
    try {
      const response = await fetch(`${backendUrl}/api/user/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email ? email.trim() : "", password }),
      });
      const data = await response.json();
      if (data.success) {
        setCartItems({});
        localStorage.removeItem("cartItems");
        setToken(data.token);
        setUser(data.user);
        toast.success(data.message || "Logged in successfully!");
        getUserCart(data.token);

        // If a visitor clicked "Add to Cart" before logging in, automatically add that product now
        if (pendingCartItemId) {
          const itemToAdd = pendingCartItemId;
          setPendingCartItemId(null);
          setLoginModalMessage("");
          setTimeout(() => {
            fetch(`${backendUrl}/api/cart/add`, {
              method: "POST",
              headers: { "Content-Type": "application/json", token: data.token },
              body: JSON.stringify({ itemId: itemToAdd, quantity: 1 }),
            })
              .then(() => {
                getUserCart(data.token);
                toast.success("Added selected product to your cart!");
              })
              .catch(console.warn);
          }, 300);
        }

        return true;
      } else {
        if (data.isBlocked || data.message?.toLowerCase().includes("blocked")) {
          setToken("");
          setUser(null);
          setCartItems({});
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          localStorage.removeItem("cartItems");
        }
        toast.error(data.message || "Login failed");
        return false;
      }
    } catch {
      toast.error("Unable to connect to server. Please try again.");
      return false;
    }
  };

  // User Register Action (INSERT - creates user account in database)
  const registerUserAction = async (name, email, password, userId = "") => {
    try {
      const response = await fetch(`${backendUrl}/api/user/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId ? userId.trim() : "",
          name: name ? name.trim() : "",
          email: email ? email.trim() : "",
          password,
        }),
      });
      const data = await response.json();
      if (data.success) {
        setToken(data.token);
        setUser(data.user);
        toast.success(data.message || "Account created successfully!");
        getUserCart(data.token);

        // If a visitor clicked "Add to Cart" before registering, automatically add that product now
        if (pendingCartItemId) {
          const itemToAdd = pendingCartItemId;
          setPendingCartItemId(null);
          setLoginModalMessage("");
          setTimeout(() => {
            fetch(`${backendUrl}/api/cart/add`, {
              method: "POST",
              headers: { "Content-Type": "application/json", token: data.token },
              body: JSON.stringify({ itemId: itemToAdd, quantity: 1 }),
            })
              .then(() => {
                getUserCart(data.token);
                toast.success("Added selected product to your cart!");
              })
              .catch(console.warn);
          }, 300);
        }

        return { success: true };
      } else {
        toast.error(data.message || "Registration failed");
        return {
          success: false,
          message: data.message,
          alreadyRegistered: data.message?.includes("already registered"),
        };
      }
    } catch {
      toast.error("Registration failed. Please check network connection.");
      return { success: false, message: "Network connection error" };
    }
  };

  // Admin / Seller Login Action (Strictly In-Memory Auth, No LocalStorage persistence)
  const loginSellerAction = async (email, password) => {
    try {
      let response = await fetch(`${backendUrl}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      let data = await response.json();

      if (!data.success) {
        response = await fetch(`${backendUrl}/api/seller/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        data = await response.json();
      }

      if (data.success) {
        // Enforce memory-only authentication: never save admin token to localStorage or sessionStorage
        setSellerToken(data.token);
        setIsSeller(true);
        if (data.admin || data.seller) {
          setSellerInfo(data.admin || data.seller);
        }
        localStorage.removeItem("sellerToken");
        localStorage.removeItem("isSeller");
        localStorage.removeItem("sellerInfo");
        sessionStorage.removeItem("sellerToken");
        sessionStorage.removeItem("isSeller");
        sessionStorage.removeItem("sellerInfo");
        toast.success(data.message || "Welcome to Admin Dashboard!");
        return true;
      } else {
        toast.error(data.message || "Invalid Admin credentials");
        return false;
      }
    } catch {
      toast.error("Admin login failed. Please check credentials and connection.");
      return false;
    }
  };

  // Admin / Seller Logout Action (Server-Side Session Revocation + In-Memory Wipe)
  const logoutSellerAction = useCallback(async () => {
    try {
      if (sellerToken) {
        await fetch(`${backendUrl}/api/admin/logout`, {
          method: "POST",
          headers: { token: sellerToken },
        });
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      setSellerToken("");
      setIsSeller(false);
      setSellerInfo(null);
      localStorage.removeItem("sellerToken");
      localStorage.removeItem("isSeller");
      localStorage.removeItem("sellerInfo");
      sessionStorage.clear();
    }
  }, [backendUrl, sellerToken]);

  // Seller Registration Action (Registers new seller account in MongoDB - Unlimited Registrations)
  const registerSellerAction = async (sellerData) => {
    try {
      const response = await fetch(`${backendUrl}/api/seller/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sellerData),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message || "Seller account registered successfully!");
        return true;
      } else {
        toast.error(data.message || "Seller registration failed");
        return false;
      }
    } catch {
      toast.error("Seller registration failed. Please try again.");
      return false;
    }
  };

  // Seller Registration Count & Login Status Action
  const getSellerCountAction = async () => {
    try {
      const response = await fetch(`${backendUrl}/api/seller/count`);
      const data = await response.json();
      return data;
    } catch {
      return { success: false, count: 0, minRequired: 1, maxAllowed: 1, isRegistrationOpen: true, isLoginEnabled: false };
    }
  };

  // Seller Forgot Password Action
  const forgotPasswordSellerAction = async (email) => {
    try {
      const response = await fetch(`${backendUrl}/api/seller/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message || "Reset instructions processed");
        return data;
      } else {
        toast.error(data.message || "Failed to process request");
        return null;
      }
    } catch {
      toast.error("Network error. Please try again.");
      return null;
    }
  };

  // Seller Reset Password Action
  const resetPasswordSellerAction = async (token, newPassword, confirmPassword) => {
    try {
      const response = await fetch(`${backendUrl}/api/seller/reset-password/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message || "Password reset successfully!");
        return true;
      } else {
        toast.error(data.message || "Password reset failed");
        return false;
      }
    } catch {
      toast.error("Failed to reset password. Token may be invalid or expired.");
      return false;
    }
  };

  // Category CRUD: Add Category
  const addCategoryAction = async (categoryData) => {
    const activeToken = sellerToken;
    if (!activeToken) {
      toast.error("Seller authorization required");
      return false;
    }

    try {
      const response = await fetch(`${backendUrl}/api/category/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token: activeToken },
        body: JSON.stringify(categoryData),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Category added successfully!");
        fetchCategories();
        return true;
      } else {
        toast.error(data.message || "Failed to add category");
        return false;
      }
    } catch {
      toast.error("Network error adding category");
      return false;
    }
  };

  // Category CRUD: Update Category
  const updateCategoryAction = async (categoryData) => {
    const activeToken = sellerToken;
    if (!activeToken) {
      toast.error("Seller authorization required");
      return false;
    }

    try {
      const response = await fetch(`${backendUrl}/api/category/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token: activeToken },
        body: JSON.stringify(categoryData),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Category updated successfully!");
        fetchCategories();
        fetchProducts(); // Refresh products in case category name changed
        return true;
      } else {
        toast.error(data.message || "Failed to update category");
        return false;
      }
    } catch {
      toast.error("Network error updating category");
      return false;
    }
  };

  // Category CRUD: Delete Category
  const deleteCategoryAction = async (categoryId) => {
    const activeToken = sellerToken;
    if (!activeToken) {
      toast.error("Seller authorization required");
      return false;
    }

    try {
      const response = await fetch(`${backendUrl}/api/category/remove`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token: activeToken },
        body: JSON.stringify({ id: categoryId }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Category removed successfully!");
        fetchCategories();
        return true;
      } else {
        toast.error(data.message || "Failed to remove category");
        return false;
      }
    } catch {
      toast.error("Network error removing category");
      return false;
    }
  };

  // Add Product to cart (Requires User Login & Stock Check)
  const addToCart = async (itemId, showToast = true) => {
    if (!user || !token) {
      setLoginModalMessage("Please login or create an account to add products to your cart.");
      setPendingCartItemId(itemId);
      setShowUserLogin(true);
      return false;
    }

    if (user.status === "Blocked") {
      logout();
      toast.error("Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.");
      return false;
    }

    const prodInfo = products.find((p) => p._id === itemId);
    const currentQty = cartItems[itemId] || 0;

    if (prodInfo) {
      if (prodInfo.inStock === false || prodInfo.isAvailable === false || prodInfo.stock <= 0) {
        toast.error("Product is currently out of stock");
        return false;
      }

      if (currentQty + 1 > prodInfo.stock) {
        toast.error(`Insufficient stock! Only ${prodInfo.stock} available.`);
        return false;
      }
    }

    setCartItems((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] || 0) + 1,
    }));

    if (showToast) toast.success("Added to Cart");

    try {
      const res = await fetch(`${backendUrl}/api/cart/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token },
        body: JSON.stringify({ itemId, quantity: 1 }),
      });
      const data = await res.json();
      if (!data.success) {
        if (data.isBlocked || data.message?.toLowerCase().includes("blocked")) {
          logout();
          toast.error("Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.");
          return false;
        }
        toast.error(data.message || "Could not sync cart with server");
        getUserCart(token);
      }
    } catch {
      console.warn("Cart API update error");
    }
    return true;
  };

  // Update cart item quantity directly (Requires User Login & Stock Check)
  const updateCartItem = async (itemId, quantity) => {
    if (!user || !token) {
      setLoginModalMessage("Please login or create an account to add products to your cart.");
      setShowUserLogin(true);
      return false;
    }

    if (user.status === "Blocked") {
      logout();
      toast.error("Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.");
      return false;
    }

    const prodInfo = products.find((p) => p._id === itemId);

    if (quantity > 0 && prodInfo && quantity > prodInfo.stock) {
      toast.error(`Insufficient stock! Maximum available is ${prodInfo.stock}`);
      return false;
    }

    setCartItems((prev) => {
      const updated = { ...prev };
      if (quantity <= 0) {
        delete updated[itemId];
      } else {
        updated[itemId] = quantity;
      }
      return updated;
    });

    try {
      const res = await fetch(`${backendUrl}/api/cart/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token },
        body: JSON.stringify({ itemId, quantity }),
      });
      const data = await res.json();
      if (!data.success) {
        if (data.isBlocked || data.message?.toLowerCase().includes("blocked")) {
          logout();
          toast.error("Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.");
          return false;
        }
        toast.error(data.message || "Failed to update cart");
        getUserCart(token);
      }
    } catch {
      console.warn("Cart API update error");
    }
    return true;
  };

  // Remove product from cart (Requires User Login)
  const removeFromCart = async (itemId, showToast = true) => {
    if (!user || !token) {
      toast.error("Please login to manage your cart!");
      setShowUserLogin(true);
      return false;
    }

    setCartItems((prev) => {
      if (!prev[itemId]) return prev;
      const updated = { ...prev };
      delete updated[itemId];
      return updated;
    });

    if (showToast) toast.success("Removed from cart");

    try {
      await fetch(`${backendUrl}/api/cart/remove`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token },
        body: JSON.stringify({ itemId }),
      });
    } catch {
      console.warn("Cart API remove error:", e.message);
    }
    return true;
  };

  // Clear Cart
  const clearCart = async () => {
    setCartItems({});
    localStorage.removeItem("cartItems");
    if (token) {
      try {
        await fetch(`${backendUrl}/api/cart/clear`, {
          method: "POST",
          headers: { token },
        });
      } catch {}
    }
  };

  // Get Cart Total Count
  const getCartCount = () => {
    return Object.values(cartItems).reduce((acc, count) => acc + count, 0);
  };

  // Get Cart Total Price
  const getCartAmount = () => {
    let totalAmount = 0;
    for (const itemId in cartItems) {
      const count = cartItems[itemId];
      if (count > 0) {
        const itemInfo = products.find((product) => product._id === itemId);
        if (itemInfo) {
          const price = itemInfo.offerPrice ?? itemInfo.price ?? 0;
          totalAmount += price * count;
        }
      }
    }
    return Math.round(totalAmount * 100) / 100;
  };

  // Seller CRUD: Add Product
  const addProductAction = async (productData) => {
    const activeToken = sellerToken;
    if (!activeToken) {
      toast.error("Seller authorization required");
      return false;
    }

    try {
      const response = await fetch(`${backendUrl}/api/product/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: activeToken,
        },
        body: JSON.stringify(productData),
      });

      const data = await response.json();
      if (data.success && data.product) {
        toast.success("Product added successfully!");
        fetchProducts(); // Sync catalog from DB
        return true;
      } else {
        toast.error(data.message || "Failed to add product");
        return false;
      }
    } catch {
      toast.error("Network error adding product");
      return false;
    }
  };

  // Seller CRUD: Update Product
  const updateProductAction = async (productData) => {
    const activeToken = sellerToken;
    if (!activeToken) {
      toast.error("Seller authorization required");
      return false;
    }

    try {
      const response = await fetch(`${backendUrl}/api/product/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token: activeToken },
        body: JSON.stringify(productData),
      });
      const data = await response.json();
      if (data.success) {
        toast.success("Product updated successfully!");
        fetchProducts();
        return true;
      } else {
        toast.error(data.message || "Failed to update product");
        return false;
      }
    } catch {
      toast.error("Network error updating product");
      return false;
    }
  };

  // Seller CRUD: Delete Product
  const deleteProductAction = async (productId) => {
    const activeToken = sellerToken;
    if (!activeToken) {
      toast.error("Seller authorization required");
      return false;
    }

    try {
      const response = await fetch(`${backendUrl}/api/product/remove`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token: activeToken },
        body: JSON.stringify({ id: productId }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success("Product removed successfully");
        fetchProducts();
        return true;
      } else {
        toast.error(data.message || "Failed to remove product");
        return false;
      }
    } catch {
      toast.error("Network error removing product");
      return false;
    }
  };

  // Seller CRUD: Toggle Stock Availability
  const toggleStockAction = async (productId) => {
    const activeToken = sellerToken;
    if (!activeToken) {
      toast.error("Seller authorization required");
      return false;
    }

    try {
      const response = await fetch(`${backendUrl}/api/product/toggle-stock`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token: activeToken },
        body: JSON.stringify({ id: productId }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message || "Stock availability updated");
        fetchProducts();
        return true;
      } else {
        toast.error(data.message || "Failed to update stock");
        return false;
      }
    } catch {
      toast.error("Network error toggling stock");
      return false;
    }
  };

  // Place Order (User)
  const placeOrderAction = async (orderPayload) => {
    if (!token) {
      toast.error("Please login to place an order");
      return false;
    }

    if (user?.status === "Blocked") {
      logout();
      toast.error("Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.");
      return false;
    }

    try {
      const response = await fetch(`${backendUrl}/api/order/place`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token },
        body: JSON.stringify(orderPayload),
      });

      const data = await response.json();
      if (data.success) {
        clearCart();
        fetchProducts();
        return true;
      } else {
        if (data.isBlocked || data.message?.toLowerCase().includes("blocked")) {
          logout();
          toast.error("Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.");
          return false;
        }
        toast.error(data.message || "Failed to place order");
        return false;
      }
    } catch {
      toast.error("Failed to connect to server to place order");
      return false;
    }
  };

  // Cancel Particular Product Item in User Order
  const cancelOrderItemAction = async (orderId, productId, itemIndex) => {
    if (!token) {
      toast.error("Please login to manage your orders");
      return false;
    }

    try {
      const response = await fetch(`${backendUrl}/api/order/cancel-item`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token },
        body: JSON.stringify({ orderId, productId, itemIndex }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(data.message || "Item cancelled successfully");
        fetchProducts();
        return true;
      } else {
        toast.error(data.message || "Failed to cancel item");
        return false;
      }
    } catch {
      toast.error("Network error cancelling item");
      return false;
    }
  };

  // Logout
  const logout = () => {
    setUser(null);
    setToken("");
    setSellerToken("");
    setIsSeller(false);
    setCartItems({});
    setPendingCartItemId(null);
    setLoginModalMessage("");
    localStorage.removeItem("cartItems");
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("sellerToken");
    localStorage.removeItem("isSeller");
    toast.success("Logged out successfully");
    navigate("/");
  };

  const value = {
    backendUrl,
    currency,
    navigate,
    user,
    setUser,
    token,
    setToken,
    sellerToken,
    setSellerToken,
    sellerInfo,
    setSellerInfo,
    isSeller,
    setIsSeller,
    showUserLogin,
    setShowUserLogin,
    loginModalMessage,
    setLoginModalMessage,
    pendingCartItemId,
    setPendingCartItemId,
    products,
    setProducts,
    categories,
    setCategories,
    searchQuery,
    setSearchQuery,
    cartItems,
    setCartItems,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    getCartCount,
    getCartAmount,
    loginUserAction,
    registerUserAction,
    loginSellerAction,
    logoutSellerAction,
    registerSellerAction,
    getSellerCountAction,
    forgotPasswordSellerAction,
    resetPasswordSellerAction,
    addCategoryAction,
    updateCategoryAction,
    deleteCategoryAction,
    addProductAction,
    updateProductAction,
    deleteProductAction,
    toggleStockAction,
    placeOrderAction,
    cancelOrderItemAction,
    logout,
    fetchProducts,
    fetchCategories,
    verifySellerAuth,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppContextProvider");
  }
  return context;
};