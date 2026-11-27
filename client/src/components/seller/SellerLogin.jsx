import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const SellerLogin = () => {
  const navigate = useNavigate();
  const { loginSellerAction } = useAppContext();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const onChangeHandler = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    if (!formData.email.trim() || !formData.password) {
      return toast.error("Please enter registered admin email and password.");
    }

    setLoading(true);

    try {
      const success = await loginSellerAction(formData.email.trim(), formData.password);
      if (success) {
        navigate("/admin/dashboard");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-gray-50">
      <form
        onSubmit={onSubmitHandler}
        className="flex flex-col gap-4 w-full max-w-md p-8 border border-gray-200 rounded-xl bg-white shadow-md"
      >
        {/* Header Title */}
        <div className="flex flex-col items-center gap-1 mb-2 text-center">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-1 text-primary">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">
            Fresh Mart Login (Seller & Admin)
          </h1>
          <p className="text-xs text-gray-500">Authorized Fresh Mart Administrator & Seller Access</p>
          <div className="w-12 h-0.5 bg-primary rounded-full mt-2"></div>
        </div>

        {/* Email Address */}
        <div>
          <label className="text-xs font-semibold text-gray-700 block mb-1 uppercase tracking-wider">
            Admin Email
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={onChangeHandler}
            placeholder="admin@example.com"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg outline-none focus:border-primary text-sm"
            required
          />
        </div>

        {/* Password */}
        <div>
          <label className="text-xs font-semibold text-gray-700 block mb-1 uppercase tracking-wider">
            Password
          </label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={onChangeHandler}
            placeholder="••••••••"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg outline-none focus:border-primary text-sm"
            required
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 mt-2 bg-primary text-white font-semibold text-sm rounded-lg hover:bg-primary-dull transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          {loading ? "Verifying Admin Credentials..." : "Sign In to Admin Panel"}
        </button>

        <div className="mt-2 text-center text-[11px] text-gray-400">
          Protected Administrator Area • Public Registration Disabled
        </div>
      </form>
    </div>
  );
};

export default SellerLogin;
