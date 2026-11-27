import express from 'express';
import {
  adminLogin,
  registerAdmin,
  verifyAdmin,
  getAdminDashboardStats,
  getAdminProducts,
  addAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  getAdminCategories,
  addAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
  getAdminOrders,
  updateAdminOrderStatus,
  getAdminUsers,
  blockUser,
  unblockUser,
  deleteUser,
  getAdminReports,
  changeAdminPassword,
  getAdminSalesCharts,
  adminLogout,
} from '../controllers/adminController.js';
import { authAdmin } from '../middlewares/auth.js';

const adminRouter = express.Router();

// Public Admin Auth Routes
adminRouter.post('/login', adminLogin);
adminRouter.post('/register', registerAdmin);

// Protected Admin Routes (Requires authAdmin middleware verification)
adminRouter.post('/logout', authAdmin, adminLogout);
adminRouter.get('/verify', authAdmin, verifyAdmin);
adminRouter.get('/dashboard-stats', authAdmin, getAdminDashboardStats);
adminRouter.get('/sales-charts', authAdmin, getAdminSalesCharts);
adminRouter.post('/change-password', authAdmin, changeAdminPassword);

// Products CRUD
adminRouter.get('/products', authAdmin, getAdminProducts);
adminRouter.post('/products/add', authAdmin, addAdminProduct);
adminRouter.post('/products/update', authAdmin, updateAdminProduct);
adminRouter.post('/products/remove', authAdmin, deleteAdminProduct);

// Categories CRUD
adminRouter.get('/categories', authAdmin, getAdminCategories);
adminRouter.post('/categories/add', authAdmin, addAdminCategory);
adminRouter.put('/categories/update', authAdmin, updateAdminCategory);
adminRouter.post('/categories/update', authAdmin, updateAdminCategory);
adminRouter.delete('/categories/delete', authAdmin, deleteAdminCategory);
adminRouter.post('/categories/delete', authAdmin, deleteAdminCategory);
adminRouter.post('/categories/remove', authAdmin, deleteAdminCategory);

// Orders Management
adminRouter.get('/orders', authAdmin, getAdminOrders);
adminRouter.post('/orders/update-status', authAdmin, updateAdminOrderStatus);

// Users Management
adminRouter.get('/users', authAdmin, getAdminUsers);
adminRouter.post('/users/block', authAdmin, blockUser);
adminRouter.post('/users/unblock', authAdmin, unblockUser);
adminRouter.post('/users/delete', authAdmin, deleteUser);

// Reports Management
adminRouter.get('/reports', authAdmin, getAdminReports);

export default adminRouter;
