import express from 'express';
import {
  registerSeller,
  loginSeller,
  forgotPasswordSeller,
  resetPasswordSeller,
  getSellerProfile,
  getSellerCount,
  logoutSeller,
} from '../controllers/sellerController.js';
import {
  addProduct,
  getSellerProducts,
  updateProduct,
  removeProduct,
  toggleStock,
} from '../controllers/productController.js';
import {
  addCategory,
  listCategories,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import {
  sellerOrders,
  updateOrderStatus,
  updateOrderPayment,
} from '../controllers/orderController.js';
import {
  listUsers,
  getSellerDashboardStats,
} from '../controllers/userController.js';
import {
  blockUser,
  unblockUser,
  deleteUser,
} from '../controllers/adminController.js';
import { authSeller } from '../middlewares/auth.js';

const sellerRouter = express.Router();

// Public Seller Authentication & Reset Password Endpoints
sellerRouter.post('/register', registerSeller);
sellerRouter.post('/login', loginSeller);
sellerRouter.post('/forgot-password', forgotPasswordSeller);
sellerRouter.post('/reset-password/:token', resetPasswordSeller);
sellerRouter.get('/count', getSellerCount);

// Protected Seller Profile & Dashboard
sellerRouter.post('/logout', authSeller, logoutSeller);
sellerRouter.get('/me', authSeller, getSellerProfile);
sellerRouter.get('/dashboard-stats', authSeller, getSellerDashboardStats);

// Protected Seller Products CRUD
sellerRouter.get('/products', authSeller, getSellerProducts);
sellerRouter.post('/products', authSeller, addProduct);
sellerRouter.put('/products/:id', authSeller, updateProduct);
sellerRouter.delete('/products/:id', authSeller, removeProduct);
sellerRouter.post('/products/toggle-stock', authSeller, toggleStock);

// Protected Seller Categories CRUD
sellerRouter.get('/categories', authSeller, listCategories);
sellerRouter.post('/categories', authSeller, addCategory);
sellerRouter.put('/categories/:id', authSeller, updateCategory);
sellerRouter.delete('/categories/:id', authSeller, deleteCategory);

// Protected Seller Orders Management
sellerRouter.get('/orders', authSeller, sellerOrders);
sellerRouter.put('/orders/:id', authSeller, updateOrderStatus);
sellerRouter.post('/orders/update-status', authSeller, updateOrderStatus);
sellerRouter.post('/orders/update-payment', authSeller, updateOrderPayment);

// Protected Seller Users List
sellerRouter.get('/users', authSeller, listUsers);
sellerRouter.post('/users/block', authSeller, blockUser);
sellerRouter.post('/users/unblock', authSeller, unblockUser);
sellerRouter.post('/users/delete', authSeller, deleteUser);

export default sellerRouter;
