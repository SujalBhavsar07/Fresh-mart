import express from 'express';
import {
  placeOrder,
  userOrders,
  getUserOrderById,
  sellerOrders,
  updateOrderStatus,
  updateOrderPayment,
  cancelUserOrder,
  cancelOrderItem,
  deleteOrder,
} from '../controllers/orderController.js';
import { authUser, authSeller } from '../middlewares/auth.js';

const orderRouter = express.Router();

orderRouter.post('/place', authUser, placeOrder);
orderRouter.get('/user-orders', authUser, userOrders);
orderRouter.get('/detail/:id', authUser, getUserOrderById);
orderRouter.post('/cancel', authUser, cancelUserOrder);
orderRouter.post('/cancel-item', authUser, cancelOrderItem);
orderRouter.get('/seller-orders', authSeller, sellerOrders);
orderRouter.post('/update-status', authSeller, updateOrderStatus);
orderRouter.post('/update-payment', authSeller, updateOrderPayment);
orderRouter.post('/delete', authSeller, deleteOrder);
orderRouter.delete('/:id', authSeller, deleteOrder);

export default orderRouter;