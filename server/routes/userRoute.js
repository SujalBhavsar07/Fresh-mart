import express from 'express';
import {
  registerUser,
  loginUser,
  sellerLogin,
  getUserProfile,
  updateUserProfile,
  verifyUserStatus,
  listUsers,
  getSellerDashboardStats,
} from '../controllers/userController.js';
import { authUser, authSeller } from '../middlewares/auth.js';

const userRouter = express.Router();

userRouter.post('/register', registerUser);
userRouter.post('/login', loginUser);
userRouter.post('/seller-login', sellerLogin);

// User Protected Routes
userRouter.get('/profile', authUser, getUserProfile);
userRouter.get('/verify', authUser, verifyUserStatus);
userRouter.get('/status', authUser, verifyUserStatus);
userRouter.post('/update-profile', authUser, updateUserProfile);

// Seller Protected Routes
userRouter.get('/users', authSeller, listUsers);
userRouter.get('/dashboard-stats', authSeller, getSellerDashboardStats);

export default userRouter;

