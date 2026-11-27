import Cart from '../models/cartModel.js';
import Product from '../models/productModel.js';
import User from '../models/userModel.js';

// Helper to extract product ID safely as string
const getProdId = (item) => {
  if (!item || !item.product) return null;
  if (typeof item.product === 'object') {
    return item.product._id ? item.product._id.toString() : null;
  }
  return item.product.toString();
};

// Get Cart Items for User
export const getCart = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    const user = await User.findById(userId);
    let cart = await Cart.findOne({ user: userId }).populate('items.product');

    if (!cart) {
      cart = new Cart({
        user: userId,
        userName: user ? user.name : '',
        items: [],
      });
      await cart.save();
    } else if (user && (!cart.userName || cart.userName !== user.name)) {
      cart.userName = user.name;
      await cart.save();
    }

    // Convert items array to object format { productId: quantity } for easy frontend usage
    const cartData = {};
    const validItems = [];

    cart.items.forEach((item) => {
      const prodId = getProdId(item);
      if (prodId && item.quantity > 0) {
        cartData[prodId] = item.quantity;
        validItems.push(item);
      }
    });

    res.json({ success: true, cartData, items: validItems, userName: cart.userName });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Add to Cart
export const addToCart = async (req, res) => {
  try {
    const userId = req.userId;
    const { itemId, quantity } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Please login to add items to cart' });
    }

    if (!itemId) {
      return res.status(400).json({ success: false, message: 'Item ID is required' });
    }

    const user = await User.findById(userId);

    // Verify stock availability
    const product = await Product.findById(itemId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.isAvailable === false || product.stock <= 0) {
      return res.status(400).json({ success: false, message: 'Product is currently out of stock' });
    }

    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = new Cart({
        user: userId,
        userName: user ? user.name : '',
        items: [],
      });
    } else if (user && (!cart.userName || cart.userName !== user.name)) {
      cart.userName = user.name;
    }

    const targetIdStr = itemId.toString();
    const itemIndex = cart.items.findIndex(
      (item) => getProdId(item) === targetIdStr
    );

    const qtyToAdd = quantity ? Number(quantity) : 1;
    const existingQty = itemIndex > -1 ? cart.items[itemIndex].quantity : 0;
    const newTotalQty = existingQty + qtyToAdd;

    if (newTotalQty > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Only ${product.stock} available.`,
      });
    }

    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = newTotalQty;
    } else {
      cart.items.push({ product: itemId, quantity: qtyToAdd });
    }

    await cart.save();

    const cartData = {};
    cart.items.forEach((item) => {
      const pid = getProdId(item);
      if (pid) cartData[pid] = item.quantity;
    });

    res.json({ success: true, message: 'Added to cart', cartData, userName: cart.userName });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Cart Item Quantity
export const updateCart = async (req, res) => {
  try {
    const userId = req.userId;
    const { itemId, quantity } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Please login to update cart' });
    }

    const user = await User.findById(userId);
    const numQty = Number(quantity);

    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = new Cart({
        user: userId,
        userName: user ? user.name : '',
        items: [],
      });
    } else if (user && (!cart.userName || cart.userName !== user.name)) {
      cart.userName = user.name;
    }

    if (numQty > 0) {
      const product = await Product.findById(itemId);
      if (product && numQty > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock. Only ${product.stock} available.`,
        });
      }
    }

    const targetIdStr = itemId ? itemId.toString() : '';

    if (numQty <= 0) {
      cart.items = cart.items.filter(
        (item) => getProdId(item) !== targetIdStr
      );
    } else {
      const itemIndex = cart.items.findIndex(
        (item) => getProdId(item) === targetIdStr
      );
      if (itemIndex > -1) {
        cart.items[itemIndex].quantity = numQty;
      } else {
        cart.items.push({ product: itemId, quantity: numQty });
      }
    }

    await cart.save();

    const cartData = {};
    cart.items.forEach((item) => {
      const pid = getProdId(item);
      if (pid) cartData[pid] = item.quantity;
    });

    res.json({ success: true, message: 'Cart updated', cartData, userName: cart.userName });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Remove From Cart
export const removeFromCart = async (req, res) => {
  try {
    const userId = req.userId;
    const { itemId } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Please login' });
    }

    const user = await User.findById(userId);
    let cart = await Cart.findOne({ user: userId });
    const targetIdStr = itemId ? itemId.toString() : '';

    if (cart) {
      if (user && (!cart.userName || cart.userName !== user.name)) {
        cart.userName = user.name;
      }
      cart.items = cart.items.filter(
        (item) => getProdId(item) !== targetIdStr
      );
      await cart.save();
    }

    const cartData = {};
    if (cart) {
      cart.items.forEach((item) => {
        const pid = getProdId(item);
        if (pid) cartData[pid] = item.quantity;
      });
    }

    res.json({ success: true, message: 'Item removed from cart', cartData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Clear Cart
export const clearCart = async (req, res) => {
  try {
    const userId = req.userId;
    if (userId) {
      await Cart.findOneAndUpdate({ user: userId }, { items: [] });
    }
    res.json({ success: true, message: 'Cart cleared' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};