import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';

const AdminChangePasswordModal = ({ isOpen, onClose, isMandatory = false, onPasswordChanged }) => {
  const { backendUrl, sellerToken, setSellerInfo, sellerInfo } = useAppContext();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      return toast.error('All password fields are required');
    }

    if (formData.newPassword !== formData.confirmPassword) {
      return toast.error('New password and confirm password do not match');
    }

    if (formData.newPassword.length < 6) {
      return toast.error('New password must be at least 6 characters long');
    }

    if (formData.newPassword === formData.currentPassword) {
      return toast.error('New password must be different from current password');
    }

    setLoading(true);
    try {
      const response = await fetch(`${backendUrl}/api/admin/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          token: sellerToken,
        },
        body: JSON.stringify({
          currentPassword: formData.currentPassword,
          newPassword: formData.newPassword,
          confirmPassword: formData.confirmPassword,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(data.message || 'Password updated successfully!');
        if (sellerInfo) {
          const updated = { ...sellerInfo, mustChangePassword: false };
          setSellerInfo(updated);
          localStorage.setItem('sellerInfo', JSON.stringify(updated));
        }
        setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        if (onPasswordChanged) onPasswordChanged();
        if (onClose) onClose();
      } else {
        toast.error(data.message || 'Failed to update password');
      }
    } catch {
      toast.error('Network error updating password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-md p-6 relative">
        {/* Close Button (Disabled if mandatory change is required) */}
        {!isMandatory && onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 font-bold text-lg p-1 cursor-pointer"
            title="Close"
          >
            ✕
          </button>
        )}

        {/* Security Shield Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800">
            {isMandatory ? 'First Login Security Notice' : 'Update Admin Password'}
          </h2>
          <p className="text-xs text-gray-500 mt-1 max-w-xs">
            {isMandatory
              ? 'You have logged in with the initial default password. For security, please set a new password to proceed.'
              : 'Keep your admin account secure with a strong password.'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
              Current Password
            </label>
            <input
              type="password"
              name="currentPassword"
              value={formData.currentPassword}
              onChange={handleChange}
              placeholder="Enter current password"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl outline-none focus:border-primary text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
              New Password
            </label>
            <input
              type="password"
              name="newPassword"
              value={formData.newPassword}
              onChange={handleChange}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl outline-none focus:border-primary text-sm"
              required
              minLength={6}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl outline-none focus:border-primary text-sm"
              required
              minLength={6}
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary hover:bg-primary-dull text-white font-semibold rounded-xl text-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {loading ? 'Updating Password...' : 'Save & Secure Account'}
            </button>
          </div>

          {!isMandatory && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 text-gray-500 hover:text-gray-700 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

export default AdminChangePasswordModal;
