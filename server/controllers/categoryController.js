import Category from '../models/categoryModel.js';
import Product from '../models/productModel.js';

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Add Category (Strictly Administrator Controlled)
export const addCategory = async (req, res) => {
  try {
    const { name, text, path, image, bgColor, description, status } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const trimmedName = name.trim();
    const safeRegexName = escapeRegex(trimmedName);
    const exists = await Category.findOne({
      $or: [
        { name: { $regex: new RegExp(`^${safeRegexName}$`, 'i') } },
        { text: { $regex: new RegExp(`^${safeRegexName}$`, 'i') } },
      ],
    });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    const newCategory = new Category({
      name: trimmedName,
      text: text || trimmedName,
      path: path || trimmedName,
      image: image || '',
      bgColor: bgColor || '#FEF6DA',
      description: description || '',
      status: status !== undefined ? Boolean(status) : true,
    });

    await newCategory.save();

    res.json({
      success: true,
      message: `Category "${newCategory.name}" added successfully`,
      category: newCategory,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// List Categories (Public / User / Admin - strictly reads from MongoDB with zero auto-seeding)
export const listCategories = async (req, res) => {
  try {
    const categories = await Category.find({}).sort({ createdAt: 1 });

    // Aggregate product counts per category
    const productCounts = await Product.aggregate([
      {
        $group: {
          _id: { $toLower: '$category' },
          count: { $sum: 1 },
        },
      },
    ]);
    const countsMap = {};
    productCounts.forEach((pc) => {
      if (pc._id) countsMap[pc._id] = pc.count;
    });

    const formattedCategories = categories.map((cat) => {
      const doc = cat.toObject();
      const count =
        countsMap[doc.name?.toLowerCase()] ||
        countsMap[doc.text?.toLowerCase()] ||
        countsMap[doc.path?.toLowerCase()] ||
        0;

      return {
        ...doc,
        productCount: count,
        text: doc.text || doc.name,
        name: doc.name || doc.text || doc.path,
        path: doc.path || doc.name,
      };
    });

    res.json({ success: true, categories: formattedCategories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Category (Admin Only)
export const updateCategory = async (req, res) => {
  try {
    const { id, name, text, path, image, bgColor, description, status } = req.body;
    const categoryId = id || req.body?.categoryId || req.params?.id;

    if (!categoryId) {
      return res.status(400).json({ success: false, message: 'Category ID is required' });
    }

    const oldCategory = await Category.findById(categoryId);
    if (!oldCategory) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const oldName = oldCategory.name;
    const oldText = oldCategory.text;

    if (name && name.trim()) {
      const trimmedName = name.trim();
      const safeRegexName = escapeRegex(trimmedName);
      const duplicate = await Category.findOne({
        _id: { $ne: oldCategory._id },
        $or: [
          { name: { $regex: new RegExp(`^${safeRegexName}$`, 'i') } },
          { text: { $regex: new RegExp(`^${safeRegexName}$`, 'i') } },
        ],
      });
      if (duplicate) {
        return res.status(400).json({ success: false, message: 'Another category with this name already exists' });
      }

      oldCategory.name = trimmedName;
      oldCategory.text = text || trimmedName;
      oldCategory.path = path || trimmedName;
    }

    if (image !== undefined) oldCategory.image = image;
    if (bgColor !== undefined) oldCategory.bgColor = bgColor;
    if (description !== undefined) oldCategory.description = description;
    if (status !== undefined) oldCategory.status = Boolean(status);

    await oldCategory.save();

    // Propagate category name update to existing products in MongoDB
    if (name && name.trim() !== oldName) {
      await Product.updateMany(
        { $or: [{ category: oldName }, { category: oldText }] },
        { $set: { category: name.trim() } }
      );
    }

    res.json({
      success: true,
      message: `Category "${oldCategory.name}" updated successfully`,
      category: oldCategory,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete Category (Admin Only - with Safety Product Count Check)
export const deleteCategory = async (req, res) => {
  try {
    const categoryId = req.body?.id || req.body?.categoryId || req.params?.id;

    if (!categoryId) {
      return res.status(400).json({ success: false, message: 'Category ID is required' });
    }

    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const safeCategoryName = escapeRegex(category.name);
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

    res.json({
      success: true,
      message: `Category "${category.name}" deleted successfully`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
