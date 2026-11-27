import jwt from 'jsonwebtoken';
import Admin from '../models/adminModel.js';
import Seller from '../models/sellerModel.js';
import User from '../models/userModel.js';

export const authUser = async (req, res, next) => {
  const token = req.headers.token || (req.headers.authorization && req.headers.authorization.split(' ')[1]);

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not Authorized. Please login again.' });
  }

  try {
    const token_decode = jwt.verify(token, process.env.JWT_SECRET || 'secret#text');
    req.userId = token_decode.id;
    req.userRole = token_decode.role || 'user';

    // Verify user exists and check account status in MongoDB
    const userDoc = await User.findById(token_decode.id);
    if (!userDoc) {
      return res.status(401).json({ success: false, message: 'User account not found. Please register or login.' });
    }

    if (userDoc.status === 'Blocked') {
      return res.status(403).json({
        success: false,
        isBlocked: true,
        message: 'Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.',
      });
    }

    req.user = userDoc;
    if (!req.body) req.body = {};
    req.body.userId = token_decode.id;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session. Please login.' });
  }
};

export const optionalAuth = async (req, res, next) => {
  const token = req.headers.token || (req.headers.authorization && req.headers.authorization.split(' ')[1]);

  if (!token) {
    req.userId = null;
    req.userRole = 'guest';
    return next();
  }

  try {
    const token_decode = jwt.verify(token, process.env.JWT_SECRET || 'secret#text');
    const userDoc = await User.findById(token_decode.id);
    if (userDoc && userDoc.status !== 'Blocked') {
      req.userId = token_decode.id;
      req.userRole = token_decode.role || 'user';
      req.user = userDoc;
      if (!req.body) req.body = {};
      req.body.userId = token_decode.id;
    } else {
      req.userId = null;
      req.userRole = 'guest';
    }
  } catch (error) {
    req.userId = null;
    req.userRole = 'guest';
  }
  next();
};

export const authSeller = async (req, res, next) => {
  const token = req.headers.token || (req.headers.authorization && req.headers.authorization.split(' ')[1]);

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not Authorized as Seller. Please login.' });
  }

  try {
    const token_decode = jwt.verify(token, process.env.JWT_SECRET || 'secret#text');
    if (token_decode.role !== 'seller' && token_decode.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied. Seller account required.' });
    }

    // Verify Seller status in MongoDB if Seller document exists
    const seller = await Seller.findById(token_decode.id);
    if (seller && seller.status === 'Blocked') {
      return res.status(403).json({ success: false, message: 'Access denied. Your Seller account is blocked.' });
    }

    // If token is admin, verify active session
    if (token_decode.role === 'admin') {
      const adminDoc = await Admin.findById(token_decode.id);
      if (!adminDoc || !adminDoc.activeSessionId || !token_decode.sessionId || adminDoc.activeSessionId !== token_decode.sessionId) {
        return res.status(401).json({
          success: false,
          sessionRevoked: true,
          message: 'Admin session has expired or been terminated. Please enter your email and password.',
        });
      }
    }

    req.sellerId = token_decode.id;
    req.adminId = token_decode.id;
    req.userId = token_decode.id;
    req.userRole = token_decode.role;
    req.sessionId = token_decode.sessionId;
    if (!req.body) req.body = {};
    if (!req.body.userId) {
      req.body.userId = token_decode.id;
    }
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired seller token.' });
  }
};

export const authAdmin = async (req, res, next) => {
  const token = req.headers.token || (req.headers.authorization && req.headers.authorization.split(' ')[1]);

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not Authorized. Please login as Admin.' });
  }

  try {
    const token_decode = jwt.verify(token, process.env.JWT_SECRET || 'secret#text');
    if (token_decode.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access Denied. You are not authorized to access the Admin Panel.' });
    }
    
    // Verify admin existence in admins collection
    const adminExists = await Admin.findById(token_decode.id);
    if (!adminExists) {
      return res.status(403).json({ success: false, message: 'Access Denied. Admin record not found.' });
    }

    // Server-side Session Revocation & Expiration Check
    if (!adminExists.activeSessionId || !token_decode.sessionId || adminExists.activeSessionId !== token_decode.sessionId) {
      return res.status(401).json({
        success: false,
        sessionRevoked: true,
        message: 'Admin session has expired or been terminated. Please enter your email and password.',
      });
    }

    req.adminId = token_decode.id;
    req.userId = token_decode.id;
    req.userRole = 'admin';
    req.sessionId = token_decode.sessionId;
    if (!req.body) req.body = {};
    if (!req.body.userId) {
      req.body.userId = token_decode.id;
    }
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired Admin token. Please login again.' });
  }
};

export default authUser;