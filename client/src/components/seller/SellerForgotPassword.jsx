import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";

const SellerForgotPassword = () => {
  const { forgotPasswordSellerAction } = useAppContext();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [resultData, setResultData] = useState(null);

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResultData(null);

    try {
      const data = await forgotPasswordSellerAction(email);
      if (data) {
        setResultData(data);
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
            Forgot Fresh Mart Password
          </h1>
          <p className="text-xs text-gray-500">Enter your registered email to receive a password reset token</p>
          <div className="w-12 h-0.5 bg-primary rounded-full mt-2"></div>
        </div>

        {/* Email Address */}
        <div>
          <label className="text-xs font-semibold text-gray-700 block mb-1 uppercase tracking-wider">
            Registered Fresh Mart Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seller@example.com"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg outline-none focus:border-primary text-sm"
            required
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 mt-2 bg-primary text-white font-semibold text-sm rounded-lg hover:bg-primary-dull transition cursor-pointer disabled:opacity-50"
        >
          {loading ? "Generating Reset Token..." : "Send Password Reset Token"}
        </button>

        {/* Development Reset URL Helper */}
        {resultData && resultData.resetUrl && (
          <div className="mt-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-xs space-y-2">
            <p className="font-bold text-emerald-800">Password Reset Link Generated!</p>
            <p className="text-emerald-700">Click below to reset your seller password:</p>
            <Link
              to={resultData.resetUrl}
              className="inline-block px-3 py-1.5 bg-emerald-600 text-white rounded font-medium hover:bg-emerald-700 transition"
            >
              Open Reset Password Form
            </Link>
          </div>
        )}

        {/* Back to Login */}
        <div className="text-xs text-center text-gray-600 mt-2">
          Remember your password?{" "}
          <Link to="/seller-login" className="text-primary font-semibold hover:underline">
            Back to Fresh Mart Login
          </Link>
        </div>
      </form>
    </div>
  );
};

export default SellerForgotPassword;
