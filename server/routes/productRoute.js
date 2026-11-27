import express from 'express';
import {
  addProduct,
  listProducts,
  getProductById,
  getSellerProducts,
  updateProduct,
  removeProduct,
  toggleStock,
} from '../controllers/productController.js';
import { authSeller } from '../middlewares/auth.js';

const productRouter = express.Router();

// Public routes
productRouter.get('/list', listProducts);
productRouter.get('/:id', getProductById);

// Seller / Admin routes (Requires authenticated seller token)
productRouter.post('/add', authSeller, addProduct);
productRouter.get('/seller-list', authSeller, getSellerProducts);
productRouter.post('/update', authSeller, updateProduct);
productRouter.post('/remove', authSeller, removeProduct);
productRouter.post('/delete', authSeller, removeProduct);
productRouter.post('/toggle-stock', authSeller, toggleStock);

export default productRouter;