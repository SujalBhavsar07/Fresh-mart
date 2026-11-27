import React, { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const SellerResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { resetPasswordSellerAction } = useAppContext();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const success = await resetPasswordSellerAction(token, newPassword, confirmPassword);
      if (success) {
        navigate("/seller-login");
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
          <h1 className="text-2xl font-bold text-gray-800">
            Reset Fresh Mart Password
          </h1>
          <p className="text-xs text-gray-500">Create a new secure password for your Fresh Mart account</p>
          <div className="w-12 h-0.5 bg-primary rounded-full mt-2"></div>
        </div>

        {/* New Password */}
        <div>
          <label className="text-xs font-semibold text-gray-700 block mb-1 uppercase tracking-wider">
            New Password
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg outline-none focus:border-primary text-sm"
            required
            minLength={6}
          />
        </div>

        {/* Confirm New Password */}
        <div>
          <label className="text-xs font-semibold text-gray-700 block mb-1 uppercase tracking-wider">
            Confirm New Password
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg outline-none focus:border-primary text-sm"
            required
            minLength={6}
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 mt-2 bg-primary text-white font-semibold text-sm rounded-lg hover:bg-primary-dull transition cursor-pointer disabled:opacity-50"
        >
          {loading ? "Resetting Password..." : "Update Password"}
        </button>

        {/* Back to Login */}
        <div className="text-xs text-center text-gray-600 mt-2">
          Remembered password?{" "}
          <Link to="/seller-login" className="text-primary font-semibold hover:underline">
            Back to Fresh Mart Login
          </Link>
        </div>
      </form>
    </div>
  );
};

export default SellerResetPassword;
