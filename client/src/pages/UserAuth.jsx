import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import { assets } from "../assets/assets";

const UserAuth = ({ initialMode = "login" }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginUserAction, registerUserAction, token } = useAppContext();

  const [mode, setMode] = useState(initialMode); // 'login' or 'register'
  const [userId, setUserId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Sync mode with route change if user navigates directly between /login and /register
  useEffect(() => {
    if (location.pathname === "/register") {
      setMode("register");
    } else if (location.pathname === "/login") {
      setMode("login");
    } else {
      setMode(initialMode);
    }
  }, [location.pathname, initialMode]);

  // If already authenticated, redirect to / immediately
  useEffect(() => {
    if (token) {
      navigate("/", { replace: true });
    }
  }, [token, navigate]);

  const handleModeSwitch = (newMode) => {
    setMode(newMode);
    setUserId("");
    setPassword("");
    if (newMode === "register") {
      navigate("/register", { replace: true });
    } else {
      navigate("/login", { replace: true });
    }
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const targetDestination = location.state?.from?.pathname || "/";

      if (mode === "register") {
        const res = await registerUserAction(name, email, password, userId);
        if (res === true || res?.success) {
          navigate(targetDestination, { replace: true });
        } else if (res?.alreadyRegistered || res?.message?.includes("already registered")) {
          // Switch to login mode while preserving email
          setMode("login");
          setPassword("");
          navigate("/login", { replace: true });
        }
      } else {
        const success = await loginUserAction(email, password);
        if (success) {
          navigate(targetDestination, { replace: true });
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-8 bg-gradient-to-br from-green-50/50 via-white to-emerald-50/40">
      {/* Brand Header */}
      <div className="flex flex-col items-center mb-6 text-center">
        <img
          src={assets.logo1}
          alt="Fresh Mart"
          className="h-14 sm:h-16 object-contain mb-2 drop-shadow-xs"
        />
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Fresh Mart
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-sm">
          {mode === "login"
            ? "Welcome back! Sign in to order your fresh items delivered straight to your door."
            : "Create your free account and start shopping fresh groceries with instant home delivery."}
        </p>
      </div>

      {/* Main Authentication Card */}
      <div className="w-full max-w-[420px] bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-8">
        {/* Tab Switcher */}
        <div className="flex bg-gray-100 p-1 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => handleModeSwitch("login")}
            className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              mode === "login"
                ? "bg-white text-primary shadow-xs"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            User Login
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch("register")}
            className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              mode === "register"
                ? "bg-white text-primary shadow-xs"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={onSubmitHandler} className="flex flex-col gap-4">
          {/* User ID (Sign Up only) */}
          {mode === "register" && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  User ID
                </label>
                <span className="text-[10px] text-gray-400 font-normal">Optional (auto-generated if empty)</span>
              </div>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="e.g. sujal101"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all font-mono"
                autoComplete="username"
              />
            </div>
          )}

          {/* Full Name (Sign Up only) */}
          {mode === "register" && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all"
                autoComplete="name"
                required
              />
            </div>
          )}

          {/* Email Address */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all"
              autoComplete="email"
              required
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-2 bg-primary hover:bg-primary-dull text-white text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Processing...
              </span>
            ) : mode === "register" ? (
              "Register & Continue to Shop"
            ) : (
              "Sign In to Fresh Mart"
            )}
          </button>
        </form>

        {/* Footer Toggle text */}
        <div className="text-center text-xs text-gray-500 mt-5 pt-4 border-t border-gray-100">
          {mode === "register" ? (
            <p>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => handleModeSwitch("login")}
                className="text-primary font-bold hover:underline cursor-pointer bg-transparent border-none p-0"
              >
                Log in here
              </button>
            </p>
          ) : (
            <p>
              New to Fresh Mart?{" "}
              <button
                type="button"
                onClick={() => handleModeSwitch("register")}
                className="text-primary font-bold hover:underline cursor-pointer bg-transparent border-none p-0"
              >
                Register here
              </button>
            </p>
          )}
        </div>
      </div>

      {/* Separate Admin Portal Link */}
      <div className="mt-8 text-center text-xs text-gray-500">
        <span>Are you a store manager or administrator? </span>
        <Link
          to="/admin/login"
          className="text-gray-700 hover:text-primary font-semibold underline underline-offset-2 transition-colors ml-1"
        >
          Fresh Mart Login (Seller & Admin) &rarr;
        </Link>
      </div>
    </div>
  );
};

export default UserAuth;
