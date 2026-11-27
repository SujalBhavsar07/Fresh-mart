import React, { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { assets } from "../assets/assets";
import { useAppContext } from "../context/AppContext";

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const {
    user,
    token,
    setShowUserLogin,
    setLoginModalMessage,
    navigate,
    setSearchQuery,
    searchQuery,
    getCartCount,
    logout,
  } = useAppContext();

  const handleCartClick = () => {
    if (!user && !token) {
      if (setLoginModalMessage) {
        setLoginModalMessage("Please login or create an account to add products to your cart.");
      }
      setShowUserLogin(true);
    } else {
      navigate("/cart");
    }
  };

  // Trigger search navigation only when typing from outside the /products page
  useEffect(() => {
    if (searchQuery && searchQuery.trim().length > 0 && location.pathname !== "/products") {
      navigate("/products");
    }
  }, [searchQuery, location.pathname, navigate]);

  const cartCount = getCartCount();

  return (
    <nav className="flex items-center justify-between px-6 md:px-16 lg:px-24 xl:px-32 py-4 border-b border-gray-300 bg-white relative transition-all z-50">
      {/* Brand Logo */}
      <NavLink to="/" onClick={() => setOpen(false)}>
        <img
          className="h-10 sm:h-14 object-contain"
          src={assets.logo1}
          alt="Fresh Mart Logo"
        />
      </NavLink>

      {/* Desktop Navigation */}
      <div className="hidden sm:flex items-center gap-5 lg:gap-7 font-medium text-sm">
        <NavLink to="/" end className={({ isActive }) => `hover:text-primary transition ${isActive ? "text-primary font-semibold" : "text-gray-700"}`}>
          Home
        </NavLink>
        <NavLink to="/products" className={({ isActive }) => `hover:text-primary transition ${isActive ? "text-primary font-semibold" : "text-gray-700"}`}>
          All Products
        </NavLink>

        {/* Desktop Search Bar */}
        <div className="hidden lg:flex items-center text-sm gap-2 border border-gray-300 px-3 py-1.5 rounded-full w-44 xl:w-56 focus-within:border-primary transition-colors">
          <input
            value={searchQuery || ""}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent outline-none placeholder-gray-400 text-sm"
            type="text"
            placeholder="Search products..."
          />
          {searchQuery ? (
            <button
              onClick={() => setSearchQuery("")}
              className="text-gray-400 hover:text-gray-700 font-bold text-xs p-0.5 cursor-pointer"
              title="Clear search"
            >
              ✕
            </button>
          ) : (
            <img
              src={assets.search_icon}
              alt="Search"
              className="w-4 h-4 opacity-60"
            />
          )}
        </div>

        {/* Cart Icon */}
        <div
          onClick={handleCartClick}
          className="relative cursor-pointer p-1"
          role="button"
          tabIndex={0}
          aria-label="View Cart"
        >
          <img
            src={assets.nav_cart_icon}
            alt="Cart"
            className="w-6 opacity-80 hover:opacity-100 transition-opacity"
          />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-2 text-[10px] font-bold text-white bg-primary w-4 h-4 rounded-full flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </div>

        {/* User Login / Profile Menu */}
        {!user ? (
          <button
            onClick={() => {
              if (setLoginModalMessage) setLoginModalMessage("");
              setShowUserLogin(true);
            }}
            className="cursor-pointer px-6 py-2 bg-primary hover:bg-primary-dull transition text-white rounded-full text-sm font-medium"
          >
            Login
          </button>
        ) : (
          <div className="relative group">
            <img
              src={assets.profile_icon}
              className="w-9 h-9 rounded-full cursor-pointer object-cover border border-gray-200"
              alt="User Profile"
            />

            <div className="hidden group-hover:block absolute top-full right-0 pt-2 z-50">
              <ul className="bg-white shadow-lg border border-gray-100 py-2 w-36 rounded-lg text-sm">
                <li
                  onClick={() => navigate("/my-orders")}
                  className="px-4 py-2 hover:bg-primary/10 cursor-pointer text-gray-700 transition-colors"
                >
                  My Orders
                </li>
                <li
                  onClick={logout}
                  className="px-4 py-2 hover:bg-primary/10 cursor-pointer text-gray-700 transition-colors border-t border-gray-100"
                >
                  Logout
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Icons Bar */}
      <div className="flex items-center gap-4 sm:hidden">
        {/* Mobile Cart Icon */}
        <div
          onClick={handleCartClick}
          className="relative cursor-pointer p-1"
          role="button"
          tabIndex={0}
        >
          <img
            src={assets.nav_cart_icon}
            alt="Cart"
            className="w-6 opacity-80"
          />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-2 text-[10px] font-bold text-white bg-primary w-4 h-4 rounded-full flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </div>

        {/* Hamburger Toggle Button */}
        <button
          onClick={() => setOpen(!open)}
          aria-label="Toggle Menu"
          className="p-1 focus:outline-none"
        >
          <img
            src={assets.menu_icon}
            alt="Menu"
            className="w-6 h-6 object-contain"
          />
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {open && (
        <div className="absolute top-full left-0 right-0 w-full bg-white shadow-lg border-b border-gray-200 py-4 flex flex-col items-start gap-3 px-6 text-base sm:hidden z-50">
          {/* Mobile Search Bar */}
          <div className="flex items-center text-sm gap-2 border border-gray-300 px-3 py-2 rounded-full w-full mb-1">
            <input
              value={searchQuery || ""}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none placeholder-gray-400 text-sm"
              type="text"
              placeholder="Search products..."
            />
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery("")}
                className="text-gray-400 hover:text-gray-700 font-bold text-xs p-0.5 cursor-pointer"
                title="Clear search"
              >
                ✕
              </button>
            ) : (
              <img
                src={assets.search_icon}
                alt="Search"
                className="w-4 h-4 opacity-60"
              />
            )}
          </div>

          <NavLink
            to="/"
            end
            onClick={() => setOpen(false)}
            className="w-full py-2 border-b border-gray-100 text-gray-700 hover:text-primary"
          >
            Home
          </NavLink>

          <NavLink
            to="/products"
            onClick={() => setOpen(false)}
            className="w-full py-2 border-b border-gray-100 text-gray-700 hover:text-primary"
          >
            All Products
          </NavLink>

          {user && (
            <NavLink
              to="/my-orders"
              onClick={() => setOpen(false)}
              className="w-full py-2 border-b border-gray-100 text-gray-700 hover:text-primary"
            >
              My Orders
            </NavLink>
          )}

          {!user ? (
            <button
              onClick={() => {
                setOpen(false);
                if (setLoginModalMessage) setLoginModalMessage("");
                setShowUserLogin(true);
              }}
              className="cursor-pointer w-full py-2.5 mt-2 bg-primary hover:bg-primary-dull transition text-white rounded-full text-sm font-medium"
            >
              Login
            </button>
          ) : (
            <button
              onClick={() => {
                setOpen(false);
                logout();
              }}
              className="cursor-pointer w-full py-2.5 mt-2 bg-primary hover:bg-primary-dull transition text-white rounded-full text-sm font-medium"
            >
              Logout
            </button>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;