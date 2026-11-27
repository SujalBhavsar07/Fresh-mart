import mongoose from 'mongoose';
import Product from '../models/productModel.js';

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Add Product (Seller)
export const addProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      offerPrice,
      category,
      subcategory,
      subCategory,
      stock,
      unit,
      image,
      images,
    } = req.body;

    const sellerId = req.userId || req.body.userId || req.body.seller;

    if (!name || !price || !category) {
      return res.status(400).json({ success: false, message: 'Name, price, and category are required' });
    }

    let imageList = [];
    if (Array.isArray(images)) {
      imageList = images;
    } else if (images && typeof images === 'string') {
      imageList = [images];
    } else if (Array.isArray(image)) {
      imageList = image;
    } else if (image && typeof image === 'string') {
      imageList = [image];
    }

    const activeSellerId = req.userId || req.body.sellerId || req.body.seller;

    const newProduct = new Product({
      _id: req.body._id || new mongoose.Types.ObjectId().toString(),
      name,
      description: description || '',
      price: Number(price),
      offerPrice: offerPrice ? Number(offerPrice) : Number(price),
      category,
      subcategory: subcategory || subCategory || category,
      stock: stock ? Number(stock) : 10,
      unit: unit || 'piece',
      image: imageList.length > 0 ? (imageList.length === 1 ? imageList[0] : imageList) : '',
      seller: activeSellerId || 'seller',
      sellerId: activeSellerId || null,
      isAvailable: stock !== undefined ? Number(stock) > 0 : true,
      inStock: stock !== undefined ? Number(stock) > 0 : true,
    });

    const savedProduct = await newProduct.save();

    res.json({
      success: true,
      message: 'Product added successfully',
      product: savedProduct,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get All Products (User / Public)
export const listProducts = async (req, res) => {
  try {
    const { category, subCategory, subcategory, search } = req.query;
    let query = {};

    if (category) {
      const safeCat = escapeRegex(category);
      query.category = { $regex: new RegExp(`^${safeCat}$`, 'i') };
    }
    const subCat = subcategory || subCategory;
    if (subCat) {
      const safeSubCat = escapeRegex(subCat);
      query.subcategory = { $regex: new RegExp(`^${safeSubCat}$`, 'i') };
    }
    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { category: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const products = await Product.find(query).sort({ createdAt: -1 });

    // Format products with inStock boolean for frontend compatibility
    const formattedProducts = products.map((prod) => {
      const doc = prod.toObject();
      let imageParsed = doc.image;
      try {
        if (typeof doc.image === 'string' && doc.image.startsWith('[')) {
          imageParsed = JSON.parse(doc.image);
        }
      } catch (e) {
        imageParsed = doc.image;
      }
      return {
        ...doc,
        image: imageParsed,
        inStock: doc.isAvailable !== false && doc.stock > 0,
      };
    });

    res.json({ success: true, products: formattedProducts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Single Product By ID
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const doc = product.toObject();
    let imageParsed = doc.image;
    try {
      if (typeof doc.image === 'string' && doc.image.startsWith('[')) {
        imageParsed = JSON.parse(doc.image);
      }
    } catch (e) {
      imageParsed = doc.image;
    }

    res.json({
      success: true,
      product: {
        ...doc,
        image: imageParsed,
        inStock: doc.isAvailable !== false && doc.stock > 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Seller Products
export const getSellerProducts = async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    const formattedProducts = products.map((prod) => {
      const doc = prod.toObject();
      let imageParsed = doc.image;
      try {
        if (typeof doc.image === 'string' && doc.image.startsWith('[')) {
          imageParsed = JSON.parse(doc.image);
        }
      } catch (e) {
        imageParsed = doc.image;
      }
      return {
        ...doc,
        image: imageParsed,
        inStock: doc.isAvailable !== false && doc.stock > 0,
      };
    });

    res.json({ success: true, products: formattedProducts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Product
export const updateProduct = async (req, res) => {
  try {
    const { id, name, description, price, offerPrice, category, subcategory, subCategory, stock, isAvailable, inStock } = req.body;
    const productId = id || req.params.id;

    if (!productId) {
      return res.status(400).json({ success: false, message: 'Product ID is required' });
    }

    const updateFields = {};
    if (name !== undefined) updateFields.name = name;
    if (description !== undefined) updateFields.description = description;
    if (price !== undefined) updateFields.price = Number(price);
    if (offerPrice !== undefined) updateFields.offerPrice = Number(offerPrice);
    if (category !== undefined) updateFields.category = category;
    if (subcategory || subCategory) updateFields.subcategory = subcategory || subCategory;
    if (stock !== undefined) updateFields.stock = Number(stock);
    if (isAvailable !== undefined) updateFields.isAvailable = isAvailable;
    if (inStock !== undefined) updateFields.isAvailable = inStock;

    const updatedProduct = await Product.findByIdAndUpdate(productId, updateFields, { new: true });

    if (!updatedProduct) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product updated successfully', product: updatedProduct });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Toggle Stock Availability
export const toggleStock = async (req, res) => {
  try {
    const { id } = req.body;
    const productId = id || req.params.id;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    product.isAvailable = !product.isAvailable;
    await product.save();

    res.json({
      success: true,
      message: `Product set to ${product.isAvailable ? 'In Stock' : 'Out of Stock'}`,
      isAvailable: product.isAvailable,
      inStock: product.isAvailable,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete Product
export const removeProduct = async (req, res) => {
  try {
    const { id } = req.body;
    const productId = id || req.params.id;

    const deleted = await Product.findByIdAndDelete(productId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};