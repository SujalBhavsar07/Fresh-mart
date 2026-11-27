import User from '../models/userModel.js';
import Order from '../models/orderModel.js';
import Product from '../models/productModel.js';
import Category from '../models/categoryModel.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Helper function to create JWT Token
const createToken = (id, role = 'user') => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET || 'secret#text', {
    expiresIn: '7d',
  });
};

// Register User
export const registerUser = async (req, res) => {
  try {
    const { userId, name, email, password, phone, address } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please fill all required fields' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanUserId = (userId || '').trim();

    // Check whether the User ID already exists in MongoDB
    if (cleanUserId) {
      const userIdExists = await User.findOne({ userId: cleanUserId });
      if (userIdExists) {
        return res.status(400).json({
          success: false,
          message: 'This User ID is already registered. Please use another User ID.',
        });
      }
    }

    // Check whether the email already exists in MongoDB
    const exists = await User.findOne({ email: cleanEmail });
    if (exists) {
      return res.status(400).json({ success: false, message: 'User already registered. Please log in.' });
    }

    // Secure password hashing
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Auto-generate clean User ID if not provided
    const finalUserId = cleanUserId || 'USR_' + Math.floor(100000 + Math.random() * 900000);

    // Save new user permanently in MongoDB
    const newUser = new User({
      userId: finalUserId,
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      phone: phone ? String(phone).trim() : '',
      address: address || '',
      role: 'user',
      status: 'Active',
    });

    const user = await newUser.save();
    const token = createToken(user._id, 'user');

    res.status(201).json({
      success: true,
      message: 'Account created successfully! Welcome.',
      token,
      user: {
        _id: user._id,
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        phone: user.phone,
        address: user.address,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      if (error.keyPattern?.userId || error.message?.includes('userId')) {
        return res.status(400).json({
          success: false,
          message: 'This User ID is already registered. Please use another User ID.',
        });
      }
      return res.status(400).json({ success: false, message: 'User already registered. Please log in.' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// Login User
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Verify user exists in MongoDB
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(400).json({ success: false, message: 'User account does not exist. Please register first.' });
    }

    // Account Status Verification (Blocked User Restriction)
    if (user.status === 'Blocked') {
      return res.status(403).json({
        success: false,
        isBlocked: true,
        message: 'Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.',
      });
    }

    // Validate password using bcrypt
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.role === 'seller') {
      return res.status(403).json({ success: false, message: 'Seller account detected. Please login via the Seller Panel.' });
    }

    const token = createToken(user._id, user.role);

    res.json({
      success: true,
      message: 'Logged in successfully!',
      token,
      user: {
        _id: user._id,
        userId: user.userId || user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status || 'Active',
        phone: user.phone,
        address: user.address,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Seller Login (Verifies existing seller account in MongoDB)
export const sellerLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Seller account does not exist' });
    }

    if (user.role !== 'seller' && user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied. Account is not authorized as Seller/Admin.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid credentials' });
    }

    const token = createToken(user._id, user.role);

    res.json({
      success: true,
      token,
      seller: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get User Profile
export const getUserProfile = async (req, res) => {
  try {
    const userId = req.userId;
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.status === 'Blocked') {
      return res.status(403).json({
        success: false,
        isBlocked: true,
        message: 'Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.',
      });
    }
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update User Profile / Address
export const updateUserProfile = async (req, res) => {
  try {
    const userId = req.userId;
    const { name, phone, address } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.status === 'Blocked') {
      return res.status(403).json({
        success: false,
        isBlocked: true,
        message: 'Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.',
      });
    }

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (address !== undefined) user.address = typeof address === 'object' ? JSON.stringify(address) : address;

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        _id: user._id,
        userId: user.userId || user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status || 'Active',
        phone: user.phone,
        address: user.address,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Verify User Auth & Block Status
export const verifyUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }
    if (user.status === 'Blocked') {
      return res.status(403).json({
        success: false,
        isBlocked: true,
        message: 'Your account has been blocked by the administrator. You cannot access Fresh Mart. Please contact the administrator for assistance.',
      });
    }
    res.json({
      success: true,
      user: {
        _id: user._id,
        userId: user.userId || user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status || 'Active',
        phone: user.phone,
        address: user.address,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Automatic User Migration (Ensures all existing users have unique userId and status)
export const migrateUsers = async () => {
  try {
    const usersNeedingMigration = await User.find({
      $or: [
        { userId: null },
        { userId: '' },
        { userId: { $exists: false } },
        { status: null },
        { status: { $exists: false } },
      ],
    });

    for (const u of usersNeedingMigration) {
      let needsSave = false;
      if (!u.userId) {
        u.userId = 'USR_' + u._id.toString().slice(-6).toUpperCase();
        needsSave = true;
      }
      if (!u.status) {
        u.status = 'Active';
        needsSave = true;
      }
      if (needsSave) {
        await u.save();
      }
    }
  } catch (err) {
    console.warn('User migration check warning:', err.message);
  }
};

// List Real Registered Users (Seller / Admin Only)
export const listUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSellerDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalCategories = await Category.countDocuments({});
    const totalProducts = await Product.countDocuments({});
    const totalOrders = await Order.countDocuments({});

    const pendingOrders = await Order.countDocuments({
      status: { $in: ['Pending', 'Order Placed', 'Confirmed', 'Packing', 'Preparing', 'Shipped', 'Out for Delivery'] },
    });
    const confirmedOrders = await Order.countDocuments({ status: 'Confirmed' });
    const preparingOrders = await Order.countDocuments({ status: 'Preparing' });
    const outForDeliveryOrders = await Order.countDocuments({ status: 'Out for Delivery' });
    const deliveredOrders = await Order.countDocuments({ status: 'Delivered' });
    const cancelledOrders = await Order.countDocuments({ status: 'Cancelled' });

    const paidOrders = await Order.countDocuments({ paymentStatus: 'Paid' });
    const unpaidOrders = await Order.countDocuments({ paymentStatus: 'Unpaid' });

    const lowStockProducts = await Product.countDocuments({ $or: [{ stock: { $lte: 5 } }, { isAvailable: false }, { inStock: false }] });

    // Non-cancelled orders for accurate sales reporting
    const nonCancelledOrders = await Order.find({ status: { $ne: 'Cancelled' } });
    const totalSales = nonCancelledOrders.reduce((sum, ord) => sum + (ord.totalAmount || ord.amount || 0), 0);

    // 1. Top Selling Items based on total quantities sold in actual orders
    const productSalesMap = {};
    for (const order of nonCancelledOrders) {
      for (const item of (order.items || [])) {
        const prodId = item.product ? (item.product._id || item.product).toString() : item.name;
        if (!productSalesMap[prodId]) {
          productSalesMap[prodId] = {
            id: prodId,
            name: item.name,
            image: item.image,
            price: Number(item.price || 0),
            quantitySold: 0,
            revenue: 0,
          };
        }
        productSalesMap[prodId].quantitySold += Number(item.quantity || 0);
        productSalesMap[prodId].revenue += Number(item.price || 0) * Number(item.quantity || 0);
      }
    }

    const topSellingArray = Object.values(productSalesMap);
    for (const topItem of topSellingArray) {
      if (topItem.id) {
        const prodDoc = await Product.findById(topItem.id);
        if (prodDoc) {
          topItem.category = prodDoc.category;
          topItem.currentStock = prodDoc.stock;
          topItem.image = Array.isArray(prodDoc.image) ? prodDoc.image[0] : (prodDoc.image || topItem.image);
        }
      }
    }

    const topSellingItems = topSellingArray
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 10);

    // 2. Monthly Total Revenue (Selected Month filter or Current Month)
    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const selectedMonth = (req.query.month && /^\d{4}-\d{2}$/.test(req.query.month)) ? req.query.month : currentMonthStr;

    const [yearNum, monthNum] = selectedMonth.split('-').map(Number);
    const startOfMonth = new Date(yearNum, monthNum - 1, 1, 0, 0, 0, 0);
    const endOfMonth = new Date(yearNum, monthNum, 0, 23, 59, 59, 999);

    const monthOrders = nonCancelledOrders.filter((ord) => {
      const d = new Date(ord.createdAt);
      return d >= startOfMonth && d <= endOfMonth;
    });

    const monthlyRevenue = monthOrders.reduce((sum, ord) => sum + (ord.totalAmount || ord.amount || 0), 0);
    const monthlyOrdersCount = monthOrders.length;

    // Available months list from order history
    const monthsSet = new Set([currentMonthStr]);
    for (const ord of nonCancelledOrders) {
      if (ord.createdAt) {
        const d = new Date(ord.createdAt);
        monthsSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
    }
    const availableMonths = Array.from(monthsSet).sort().reverse();

    const recentOrders = await Order.find({})
      .sort({ createdAt: -1 })
      .limit(6);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalCategories,
        totalProducts,
        totalOrders,
        pendingOrders,
        confirmedOrders,
        preparingOrders,
        outForDeliveryOrders,
        deliveredOrders,
        completedOrders: deliveredOrders,
        cancelledOrders,
        paidOrders,
        unpaidOrders,
        totalSales: Math.round(totalSales * 100) / 100,
        monthlyRevenue: Math.round(monthlyRevenue * 100) / 100,
        monthlyOrdersCount,
        selectedMonth,
        availableMonths,
        topSellingItems,
        recentOrders,
        lowStockProducts,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

