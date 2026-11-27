import React, { useState } from "react";
import { useAppContext } from "../context/AppContext";

const Login = () => {
  const {
    setShowUserLogin,
    loginModalMessage,
    setLoginModalMessage,
    loginUserAction,
    registerUserAction,
  } = useAppContext();

  const [state, setState] = useState("login"); // 'login' or 'register'
  const [userId, setUserId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    setShowUserLogin(false);
    if (setLoginModalMessage) setLoginModalMessage("");
  };

  const handleStateSwitch = (newState) => {
    setState(newState);
    setUserId("");
    setPassword("");
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (state === "register") {
        const res = await registerUserAction(name, email, password, userId);
        if (res === true || res?.success) {
          handleClose();
        } else if (res?.alreadyRegistered || res?.message?.includes("already registered")) {
          // Switch to login state and keep email so user can sign in immediately
          setState("login");
          setPassword("");
        }
      } else {
        const success = await loginUserAction(email, password);
        if (success) {
          handleClose();
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 text-sm text-gray-600 bg-black/60 backdrop-blur-xs transition-opacity animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col gap-4 w-full max-w-[400px] p-6 sm:p-8 text-gray-600 rounded-2xl shadow-2xl border border-gray-100 bg-white"
      >
        {/* Close Button: Allows visitors to close the popup and continue browsing */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 transition-colors text-lg leading-none p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
          aria-label="Close modal"
          title="Continue browsing"
        >
          ✕
        </button>

        {/* Heading & Notification Banner */}
        <div className="text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>

          <p className="text-xl sm:text-2xl font-bold text-gray-800">
            <span className="text-primary">User</span>{" "}
            {state === "login" ? "Login" : "Registration"}
          </p>

          {/* Cart requirement message: Prominently displayed if visitor clicked Add to Cart */}
          {loginModalMessage ? (
            <div className="mt-3 p-3 bg-amber-50 border border-amber-200/80 rounded-xl text-left flex items-start gap-2.5">
              <svg className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <p className="text-xs font-medium text-amber-800 leading-snug">
                {loginModalMessage}
              </p>
            </div>
          ) : (
            <p className="text-xs text-gray-500 mt-1">
              {state === "login"
                ? "Welcome back! Please enter your details to continue."
                : "Create an account to start shopping and placing orders."}
            </p>
          )}
        </div>

        {/* Two Options: Clear Tab Switcher between Login and Register */}
        <div className="flex bg-gray-100 p-1 rounded-xl mt-1">
          <button
            type="button"
            onClick={() => handleStateSwitch("login")}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              state === "login"
                ? "bg-white text-primary shadow-xs"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => handleStateSwitch("register")}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              state === "register"
                ? "bg-white text-primary shadow-xs"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Register
          </button>
        </div>

        {/* Authentication Form */}
        <form onSubmit={onSubmitHandler} className="flex flex-col gap-3 mt-1">
          {/* User ID Field (Register Only) */}
          {state === "register" && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-medium text-gray-700">
                  User ID
                </label>
                <span className="text-[10px] text-gray-400">Optional</span>
              </div>
              <input
                onChange={(e) => setUserId(e.target.value)}
                value={userId}
                placeholder="e.g. sujal101"
                className="border border-gray-300 rounded-lg w-full px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all font-mono"
                type="text"
                autoComplete="username"
              />
            </div>
          )}

          {/* Name Field (Register Only) */}
          {state === "register" && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                onChange={(e) => setName(e.target.value)}
                value={name}
                placeholder="John Doe"
                className="border border-gray-300 rounded-lg w-full px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all"
                type="text"
                autoComplete="name"
                required
              />
            </div>
          )}

          {/* Email Field */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              placeholder="user@example.com"
              className="border border-gray-300 rounded-lg w-full px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all"
              type="email"
              autoComplete="email"
              required
            />
          </div>

          {/* Password Field */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              placeholder="••••••••"
              className="border border-gray-300 rounded-lg w-full px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all"
              type="password"
              autoComplete={state === "login" ? "current-password" : "new-password"}
              required
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="bg-primary hover:bg-primary-dull transition-colors text-white w-full py-2.5 rounded-lg font-semibold text-sm cursor-pointer mt-2 disabled:opacity-50 shadow-sm"
          >
            {loading
              ? "Processing..."
              : state === "register"
              ? "Create Account & Continue"
              : "Sign In"}
          </button>
        </form>

        {/* Footer Toggle text */}
        <div className="text-xs text-center text-gray-500 pt-1">
          {state === "register" ? (
            <p>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => handleStateSwitch("login")}
                className="text-primary font-semibold hover:underline cursor-pointer bg-transparent p-0 border-none"
              >
                Sign in here
              </button>
            </p>
          ) : (
            <p>
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => handleStateSwitch("register")}
                className="text-primary font-semibold hover:underline cursor-pointer bg-transparent p-0 border-none"
              >
                Register here
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
