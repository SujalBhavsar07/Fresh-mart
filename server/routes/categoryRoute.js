import express from 'express';
import {
  addCategory,
  listCategories,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { authAdmin } from '../middlewares/auth.js';

const categoryRouter = express.Router();

// Public routes (Visitors & Customers can view categories dynamically from MongoDB)
categoryRouter.get('/list', listCategories);

// Protected Administrator routes (Only authenticated admin can create, update, or delete categories)
categoryRouter.post('/add', authAdmin, addCategory);
categoryRouter.put('/update', authAdmin, updateCategory);
categoryRouter.post('/update', authAdmin, updateCategory);
categoryRouter.delete('/delete', authAdmin, deleteCategory);
categoryRouter.delete('/delete/:id', authAdmin, deleteCategory);
categoryRouter.post('/delete', authAdmin, deleteCategory);
categoryRouter.post('/remove', authAdmin, deleteCategory);

export default categoryRouter;
