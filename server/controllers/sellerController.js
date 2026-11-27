import Seller from '../models/sellerModel.js';
import Admin from '../models/adminModel.js';
import User from '../models/userModel.js';
import Order from '../models/orderModel.js';
import Product from '../models/productModel.js';
import Category from '../models/categoryModel.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// Helper: Create Seller/Admin JWT Token with session ID
const createSellerToken = (id, role = 'admin', sessionId = null) => {
  const payload = { id, role };
  if (sessionId) payload.sessionId = sessionId;
  return jwt.sign(payload, process.env.JWT_SECRET || 'secret#text', {
    expiresIn: '4h',
  });
};

// 1. Seller Registration (Public registration disabled per requirement: Only ONE authorized admin)
export const registerSeller = async (req, res) => {
  return res.status(403).json({
    success: false,
    message: 'Public registration is disabled. Only ONE authorized admin account is permitted.',
  });
};

// 2. Admin / Seller Login (Checks dedicated Admin account)
export const loginSeller = async (req, res) => {
  try {
    const { email, sellerId, password } = req.body;
    const identifier = (email || sellerId || '').toLowerCase().trim();

    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Email and Password are required' });
    }

    // Check single Admin collection first
    const admin = await Admin.findOne({ email: identifier });
    if (admin) {
      const isMatch = await bcrypt.compare(password, admin.password);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Invalid Admin credentials' });
      }

      const sessionId = crypto.randomUUID();
      admin.activeSessionId = sessionId;
      await admin.save();

      const token = createSellerToken(admin._id, 'admin', sessionId);

      return res.json({
        success: true,
        message: 'Logged in successfully as Admin',
        token,
        seller: {
          _id: admin._id,
          sellerId: admin.adminId || admin._id,
          name: admin.name || 'Admin',
          email: admin.email,
          role: 'admin',
          status: 'Active',
          mustChangePassword: admin.mustChangePassword ?? true,
        },
      });
    }

    // Fallback: Check Seller collection
    let seller = await Seller.findOne({
      $or: [{ email: identifier }, { sellerId: identifier }]
    }).select('+password');

    if (!seller) {
      const user = await User.findOne({ email: identifier }).select('+password');
      if (user && (user.role === 'seller' || user.role === 'admin')) {
        seller = user;
      }
    }

    if (!seller) {
      return res.status(400).json({ success: false, message: 'Invalid credentials or Admin account does not exist' });
    }

    if (seller.status && seller.status === 'Blocked') {
      return res.status(403).json({ success: false, message: 'Your account has been blocked. Please contact support.' });
    }

    const isMatch = await bcrypt.compare(password, seller.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid credentials' });
    }

    const token = createSellerToken(seller._id, seller.role || 'admin');

    res.json({
      success: true,
      message: 'Logged in successfully',
      token,
      seller: {
        _id: seller._id,
        sellerId: seller.sellerId || seller._id,
        name: seller.name,
        email: seller.email,
        role: seller.role || 'admin',
        status: seller.status || 'Active',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Seller Forgot Password (Database Only)
export const forgotPasswordSeller = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
    }

    const trimmedEmail = email.toLowerCase().trim();

    let seller = await Seller.findOne({ email: trimmedEmail });

    if (!seller) {
      seller = await User.findOne({ email: trimmedEmail, role: { $in: ['seller', 'admin'] } });
    }

    if (!seller) {
      return res.json({
        success: true,
        message: 'If an account exists for this email, a password reset token has been generated.',
      });
    }

    // Generate crypto SHA-256 single-use reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    seller.resetPasswordTokenHash = resetTokenHash;
    seller.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour expiration
    seller.resetPasswordUsed = false;

    await seller.save();

    res.json({
      success: true,
      message: 'Password reset link generated successfully.',
      resetToken,
      resetUrl: `/seller-reset-password/${resetToken}`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 4. Seller Reset Password
export const resetPasswordSeller = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword, confirmPassword, password } = req.body;
    const targetPassword = newPassword || password;

    if (!token) {
      return res.status(400).json({ success: false, message: 'Reset token is required' });
    }

    if (!targetPassword) {
      return res.status(400).json({ success: false, message: 'New password is required' });
    }

    if (confirmPassword && targetPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Password and Confirm Password do not match' });
    }

    if (targetPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    let seller = await Seller.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: Date.now() },
      resetPasswordUsed: false,
    });

    if (!seller) {
      seller = await User.findOne({
        resetPasswordTokenHash: tokenHash,
        resetPasswordExpires: { $gt: Date.now() },
        resetPasswordUsed: false,
      });
    }

    if (!seller) {
      return res.status(400).json({ success: false, message: 'Invalid, expired, or already used reset token. Please request a new link.' });
    }

    // Hash new password securely with bcrypt
    const salt = await bcrypt.genSalt(10);
    seller.password = await bcrypt.hash(targetPassword, salt);

    // Invalidate reset token
    seller.resetPasswordTokenHash = null;
    seller.resetPasswordExpires = null;
    seller.resetPasswordUsed = true;
    seller.passwordChangedAt = Date.now();

    await seller.save();

    res.json({
      success: true,
      message: 'Password reset successfully. Please login with your new password.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 5. Get Current Authenticated Admin/Seller Profile
export const getSellerProfile = async (req, res) => {
  try {
    const sellerId = req.userId;
    let seller = await Admin.findById(sellerId).select('-password');
    if (!seller) {
      seller = await Seller.findById(sellerId).select('-password');
    }
    if (!seller) {
      seller = await User.findById(sellerId).select('-password');
    }
    if (!seller) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    res.json({ success: true, seller });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 6. Get Public Seller Registration Count & Login Status
export const getSellerCount = async (req, res) => {
  try {
    const adminCount = await Admin.countDocuments();
    const sellerCount = await Seller.countDocuments();
    res.json({
      success: true,
      count: adminCount + sellerCount,
      minRequired: 1,
      isRegistrationOpen: false,
      isLoginEnabled: true,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 7. Seller/Admin Logout (Server-side Session Revocation)
export const logoutSeller = async (req, res) => {
  try {
    const id = req.adminId || req.sellerId || req.userId;
    if (id) {
      await Admin.findByIdAndUpdate(id, { activeSessionId: null });
    }
    res.json({ success: true, message: 'Seller/Admin session ended successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
