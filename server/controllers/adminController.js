import mongoose from 'mongoose';
import crypto from 'crypto';
import Admin from '../models/adminModel.js';
import User from '../models/userModel.js';
import Product from '../models/productModel.js';
import Category from '../models/categoryModel.js';
import Order from '../models/orderModel.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Helper function to create Admin JWT Token with active session ID
const createAdminToken = (id, sessionId) => {
  return jwt.sign({ id, role: 'admin', sessionId }, process.env.JWT_SECRET || 'secret#text', {
    expiresIn: '4h',
  });
};

// Admin Login (Queries dedicated 'admins' collection and sets active session)
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (!admin) {
      return res.status(400).json({ success: false, message: 'Admin account does not exist' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid Admin credentials' });
    }

    // Generate fresh session ID to enforce single active session and server-side revocation
    const sessionId = crypto.randomUUID();
    admin.activeSessionId = sessionId;
    await admin.save();

    const token = createAdminToken(admin._id, sessionId);

    res.json({
      success: true,
      message: 'Admin authentication successful',
      token,
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        mustChangePassword: admin.mustChangePassword ?? false,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Logout (Terminates session server-side in MongoDB)
export const adminLogout = async (req, res) => {
  try {
    const adminId = req.adminId || req.userId;
    if (adminId) {
      await Admin.findByIdAndUpdate(adminId, { activeSessionId: null });
    }
    res.json({
      success: true,
      message: 'Admin session terminated successfully.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Registration (Strictly disabled - Only ONE single pre-configured Admin allowed)
export const registerAdmin = async (req, res) => {
  return res.status(403).json({
    success: false,
    message: 'Public admin registration is disabled. Only ONE authorized admin account is permitted.',
  });
};

// Verify Admin Auth State (centralized session verification via 'admins' collection)
export const verifyAdmin = async (req, res) => {
  try {
    const admin = await Admin.findById(req.userId).select('-password');
    if (!admin || admin.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access Denied. You are not authorized to access the Admin Panel.',
      });
    }
    res.json({
      success: true,
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Dashboard Stats (Calculated dynamically from real database records)
export const getAdminDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalProducts = await Product.countDocuments();
    const lowStockProducts = await Product.countDocuments({ stock: { $lte: 5 } });
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({
      status: { $in: ['Pending', 'Order Placed', 'Confirmed', 'Packing', 'Preparing', 'Shipped', 'Out for Delivery'] },
    });
    const completedOrders = await Order.countDocuments({ status: 'Delivered' });
    const cancelledOrders = await Order.countDocuments({ status: 'Cancelled' });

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
        totalProducts,
        lowStockProducts,
        totalOrders,
        pendingOrders,
        completedOrders,
        deliveredOrders: completedOrders,
        cancelledOrders,
        totalSales: Math.round(totalSales * 100) / 100,
        monthlyRevenue: Math.round(monthlyRevenue * 100) / 100,
        monthlyOrdersCount,
        selectedMonth,
        availableMonths,
        topSellingItems,
        recentOrders,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Products List
export const getAdminProducts = async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    res.json({ success: true, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Add Product
export const addAdminProduct = async (req, res) => {
  try {
    const { name, category, price, offerPrice, image, description, inStock, stock } = req.body;
    if (!name || !category || !price) {
      return res.status(400).json({ success: false, message: 'Name, category, and price are required' });
    }

    const newProduct = new Product({
      _id: req.body._id || new mongoose.Types.ObjectId().toString(),
      name,
      category,
      price: Number(price),
      offerPrice: offerPrice ? Number(offerPrice) : Number(price),
      image: Array.isArray(image) ? image : [image || ''],
      description: Array.isArray(description) ? description : [description || ''],
      inStock: inStock !== undefined ? inStock : true,
      stock: stock ? Number(stock) : 10,
    });

    const product = await newProduct.save();
    res.json({ success: true, message: 'Product added successfully', product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Update Product
export const updateAdminProduct = async (req, res) => {
  try {
    const { id, name, category, price, offerPrice, image, description, inStock, stock } = req.body;
    const productId = id || req.params?.id;
    if (!productId) {
      return res.status(400).json({ success: false, message: 'Product ID is required' });
    }
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (name) product.name = name;
    if (category) product.category = category;
    if (price !== undefined) product.price = Number(price);
    if (offerPrice !== undefined) product.offerPrice = Number(offerPrice);
    if (image !== undefined) product.image = image;
    if (description !== undefined) product.description = description;
    if (inStock !== undefined) product.inStock = Boolean(inStock);
    if (stock !== undefined) product.stock = Number(stock);

    await product.save();
    res.json({ success: true, message: 'Product updated successfully', product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Delete Product
export const deleteAdminProduct = async (req, res) => {
  try {
    const { id } = req.body;
    const productId = id || req.params?.id;
    if (!productId) {
      return res.status(400).json({ success: false, message: 'Product ID is required' });
    }
    await Product.findByIdAndDelete(productId);
    res.json({ success: true, message: 'Product removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Categories List
export const getAdminCategories = async (req, res) => {
  try {
    const categories = await Category.find({}).sort({ createdAt: -1 });
    res.json({ success: true, categories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Add Category
export const addAdminCategory = async (req, res) => {
  try {
    const { name, text, path, image, bgColor, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const trimmedName = name.trim();
    const exists = await Category.findOne({ name: trimmedName });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    const category = new Category({
      name: trimmedName,
      text: text || trimmedName,
      path: path || trimmedName,
      image: image || '',
      bgColor: bgColor || '#FFFFFF',
      description: description || '',
    });

    await category.save();
    res.json({ success: true, message: 'Category created successfully', category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Update Category
export const updateAdminCategory = async (req, res) => {
  try {
    const { id, name, text, path, image, bgColor, description } = req.body;
    const categoryId = id || req.params?.id;
    if (!categoryId) {
      return res.status(400).json({ success: false, message: 'Category ID is required' });
    }
    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (name) category.name = name.trim();
    if (text !== undefined) category.text = text;
    if (path !== undefined) category.path = path;
    if (image !== undefined) category.image = image;
    if (bgColor !== undefined) category.bgColor = bgColor;
    if (description !== undefined) category.description = description;

    await category.save();
    res.json({ success: true, message: 'Category updated successfully', category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Delete Category (with Product Assignment Safety Check)
export const deleteAdminCategory = async (req, res) => {
  try {
    const { id, categoryId: catId } = req.body;
    const categoryId = id || catId || req.params?.id;
    if (!categoryId) {
      return res.status(400).json({ success: false, message: 'Category ID is required' });
    }

    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const safeCategoryName = category.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const assignedProducts = await Product.countDocuments({
      category: { $regex: new RegExp(`^${safeCategoryName}$`, 'i') },
    });

    if (assignedProducts > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category "${category.name}". ${assignedProducts} product(s) are currently assigned to it. Please reassign or remove those products first.`,
      });
    }

    await Category.findByIdAndDelete(categoryId);
    res.json({ success: true, message: `Category "${category.name}" deleted successfully` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Orders List
export const getAdminOrders = async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Update Order Status
export const updateAdminOrderStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const previousStatus = order.status;
    order.status = status;
    await order.save();

    // If order was newly set to 'Cancelled', restore stock in MongoDB
    if (status === 'Cancelled' && previousStatus !== 'Cancelled') {
      for (const item of order.items) {
        const prodId = (item.product && typeof item.product === 'object') ? (item.product._id || item.product.id) : item.product;
        if (prodId) {
          const prod = await Product.findById(prodId);
          if (prod) {
            prod.stock = (prod.stock || 0) + item.quantity;
            prod.isAvailable = true;
            await prod.save();
          }
        }
      }
    }

    res.json({ success: true, message: 'Order status updated successfully', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Users List (Real registered users only, excluding admin)
export const getAdminUsers = async (req, res) => {
  try {
    const users = await User.find({ role: 'user' }).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Block User
export const blockUser = async (req, res) => {
  try {
    const targetUserId = req.body.targetUserId || req.body.userId;
    if (!targetUserId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin' || (req.adminId && user._id.toString() === req.adminId.toString())) {
      return res.status(403).json({ success: false, message: 'Cannot block administrator accounts.' });
    }

    user.status = 'Blocked';
    await user.save();

    res.json({
      success: true,
      message: `User "${user.name}" has been blocked successfully.`,
      user: {
        _id: user._id,
        userId: user.userId || user._id,
        name: user.name,
        email: user.email,
        status: user.status,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Unblock User
export const unblockUser = async (req, res) => {
  try {
    const targetUserId = req.body.targetUserId || req.body.userId;
    if (!targetUserId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.status = 'Active';
    await user.save();

    res.json({
      success: true,
      message: `User "${user.name}" has been unblocked successfully.`,
      user: {
        _id: user._id,
        userId: user.userId || user._id,
        name: user.name,
        email: user.email,
        status: user.status,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Delete User
export const deleteUser = async (req, res) => {
  try {
    const targetUserId = req.body.targetUserId || req.body.userId;
    if (!targetUserId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin' || (req.adminId && user._id.toString() === req.adminId.toString())) {
      return res.status(403).json({ success: false, message: 'Cannot delete administrator accounts.' });
    }

    // Preserve order history: Orders remain untouched with customer delivery details
    await User.findByIdAndDelete(targetUserId);

    res.json({
      success: true,
      message: `User "${user.name}" deleted successfully. Order history has been preserved.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Reports Data
export const getAdminReports = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalProducts = await Product.countDocuments();
    const lowStockProducts = await Product.countDocuments({ stock: { $lte: 5 } });
    const totalOrders = await Order.countDocuments();
    
    const orders = await Order.find({});
    const totalRevenue = orders.reduce((sum, ord) => sum + (ord.totalAmount || 0), 0);
    const completedOrders = orders.filter(o => o.status === 'Delivered').length;
    const cancelledOrders = orders.filter(o => o.status === 'Cancelled').length;
    const activeOrders = totalOrders - completedOrders - cancelledOrders;

    res.json({
      success: true,
      report: {
        totalUsers,
        totalProducts,
        lowStockProducts,
        totalOrders,
        completedOrders,
        cancelledOrders,
        activeOrders,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Change Admin Password (Mandatory initial password update on first login)
export const changeAdminPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password, new password, and confirm password are required',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirm password do not match',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long',
      });
    }

    if (newPassword === currentPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password',
      });
    }

    const admin = await Admin.findById(req.userId);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin account not found',
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    const salt = await bcrypt.genSalt(10);
    admin.password = await bcrypt.hash(newPassword, salt);
    admin.mustChangePassword = false;
    admin.lastPasswordChange = new Date();
    await admin.save();

    res.json({
      success: true,
      message: 'Admin password updated successfully. You now have full access.',
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        mustChangePassword: false,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/admin/sales-charts
// Returns ONLY TWO database-driven charts:
// 1. Top-Selling Products (Horizontal Bar Chart)
// 2. Monthly Revenue (Vertical Column / Bar Chart)
export const getAdminSalesCharts = async (req, res) => {
  try {
    // Exclude cancelled orders
    const matchStage = {
      status: { $nin: ['Cancelled', 'cancelled'] },
    };

    // 1. Chart 1: Top-Selling Products Aggregation
    const topProductsPipeline = [
      { $match: matchStage },
      { $unwind: '$items' },
      {
        $group: {
          _id: { $trim: { input: '$items.name' } },
          name: { $first: { $trim: { input: '$items.name' } } },
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: {
            $sum: {
              $multiply: [
                { $ifNull: ['$items.price', 0] },
                '$items.quantity',
              ],
            },
          },
          image: { $first: '$items.image' },
        },
      },
      { $sort: { totalQuantity: -1, totalRevenue: -1 } },
      { $limit: 10 },
    ];

    const results = await Order.aggregate(topProductsPipeline);

    const topSellingItems = (results || []).map((item, index) => ({
      rank: index + 1,
      name: item.name || item._id,
      quantity: item.totalQuantity || 0,
      revenue: Math.round((item.totalRevenue || 0) * 100) / 100,
      image: item.image || '',
    }));

    // 2. Chart 2: Monthly Revenue Aggregation
    const monthlyPipeline = [
      { $match: matchStage },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$createdAt' },
          },
          revenue: {
            $sum: { $ifNull: ['$totalAmount', '$amount'] },
          },
          ordersCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ];

    const monthlyRaw = await Order.aggregate(monthlyPipeline);
    const monthlyMap = {};
    (monthlyRaw || []).forEach((m) => {
      if (m._id) {
        monthlyMap[m._id] = {
          revenue: Math.round((m.revenue || 0) * 100) / 100,
          ordersCount: m.ordersCount || 0,
        };
      }
    });

    // Generate rolling 6 months timeline ending at current month
    const now = new Date();
    const monthsTimeline = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const existing = monthlyMap[key] || { revenue: 0, ordersCount: 0 };
      monthsTimeline.push({
        monthKey: key,
        monthName: monthNames[d.getMonth()],
        shortLabel: `${monthNames[d.getMonth()]} '${String(d.getFullYear()).slice(-2)}`,
        fullLabel: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
        revenue: existing.revenue,
        ordersCount: existing.ordersCount,
        isCurrentMonth: i === 0,
      });
    }

    const totalSoldQuantity = topSellingItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalRevenueTimeline = monthsTimeline.reduce((sum, item) => sum + item.revenue, 0);

    res.json({
      success: true,
      topSellingItems,
      monthlyRevenueData: monthsTimeline,
      totalSoldQuantity,
      totalRevenueTimeline,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to aggregate sales charts data: ' + error.message,
    });
  }
};
