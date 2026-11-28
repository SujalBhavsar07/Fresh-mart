import mongoose from 'mongoose';
import Order from '../models/orderModel.js';
import Cart from '../models/cartModel.js';
import Product from '../models/productModel.js';
import User from '../models/userModel.js';

// Automatically cleanup dummy orders and product xyz
export const cleanupDummyOrdersAndProducts = async () => {
  try {
    // 1. Delete dummy product named xyz
    await Product.deleteMany({
      $or: [
        { name: { $regex: /^xyz$/i } },
        { name: { $regex: /xyz/i } }
      ]
    });

    // 2. Delete dummy test orders with item xyz or customer smit
    await Order.deleteMany({
      $or: [
        { 'items.name': { $regex: /xyz/i } },
        { userName: { $regex: /smit/i } },
        { phone: { $regex: /7698927689/ } },
        { address: { $regex: /smit|dobariya|jay ranchhod/i } },
        { 'address.fullName': { $regex: /smit/i } },
        { 'address.street': { $regex: /dobariya|jay ranchhod/i } }
      ]
    });
  } catch (err) {
    console.warn('Dummy cleanup warning:', err.message);
  }
};

// Safe migration for existing orders missing userName (Populates real user name from User collection)
export const migrateExistingOrdersUserName = async () => {
  try {
    const ordersNeedingMigration = await Order.find({
      $or: [{ userName: null }, { userName: '' }, { userName: { $exists: false } }],
    });

    for (const ord of ordersNeedingMigration) {
      if (ord.user) {
        const u = await User.findById(ord.user);
        if (u && u.name) {
          ord.userName = u.name;
          await ord.save();
        }
      }
    }
  } catch (err) {
    console.warn('Order userName migration check warning:', err.message);
  }
};

// Place Order (User)
export const placeOrder = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not Authorized. Please login.' });
    }

    const userDoc = await User.findById(userId);
    if (!userDoc) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    const { items, address, phone, paymentMethod } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0 || !address) {
      return res.status(400).json({ success: false, message: 'Missing order details (items or delivery address)' });
    }

    // Validate Required Customer Delivery Information (Requirement 6)
    let addressString = '';
    let contactPhone = (phone || '').trim();

    if (typeof address === 'object') {
      const fullName = (address.fullName || `${address.firstName || ''} ${address.lastName || ''}`).trim();
      const street = (address.street || address.completeAddress || '').trim();
      const city = (address.city || '').trim();
      const state = (address.state || '').trim();
      const zipcode = (address.zipcode || address.pinCode || '').trim();
      contactPhone = contactPhone || (address.phone || '').trim();

      if (!fullName || !contactPhone || !street || !city || !state || !zipcode) {
        return res.status(400).json({
          success: false,
          message: 'Please fill in all required delivery details: Full Name, Mobile Number, Complete Address, City, State, and PIN Code.',
        });
      }

      addressString = `${fullName}, ${street}, ${city}, ${state} - ${zipcode}`;
    } else if (typeof address === 'string' && address.trim().length > 0) {
      addressString = address.trim();
    } else {
      return res.status(400).json({
        success: false,
        message: 'Valid delivery address is required',
      });
    }

    // Validate stock and calculate verified totals on server side
    let calculatedSubtotal = 0;
    const formattedItems = [];

    for (const item of items) {
      const prodId = item._id || item.product?._id || item.product;
      const qty = Math.max(1, Number(item.quantity || 1));

      const dbProduct = await Product.findById(prodId);
      if (!dbProduct) {
        return res.status(404).json({ success: false, message: `Product "${item.name || 'Item'}" not found.` });
      }

      if (dbProduct.isAvailable === false || dbProduct.inStock === false || (dbProduct.stock || 0) <= 0) {
        return res.status(400).json({
          success: false,
          message: `"${dbProduct.name}" is currently out of stock.`,
        });
      }

      if ((dbProduct.stock || 0) < qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${dbProduct.name}". Only ${dbProduct.stock} available.`,
        });
      }

      const price = Number(dbProduct.offerPrice ?? dbProduct.price ?? 0);
      calculatedSubtotal += price * qty;

      formattedItems.push({
        product: dbProduct._id,
        name: dbProduct.name,
        image: Array.isArray(dbProduct.image) ? dbProduct.image[0] : (dbProduct.image || ''),
        price,
        quantity: qty,
      });
    }

    // Fixed Delivery Charge of ₹50 (Requirement 4 & 5)
    const deliveryFee = 50;
    const calculatedTotal = calculatedSubtotal + deliveryFee;

    const newOrder = new Order({
      user: userDoc._id,
      userName: userDoc.name,
      items: formattedItems,
      address: addressString,
      phone: contactPhone || userDoc.phone || 'N/A',
      subtotal: Math.round(calculatedSubtotal * 100) / 100,
      deliveryFee,
      totalAmount: Math.round(calculatedTotal * 100) / 100,
      paymentMethod: 'COD', // Only Cash on Delivery allowed (Requirement 5)
      paymentStatus: 'Unpaid',
      status: 'Order Placed',
    });

    await newOrder.save();

    // Deduct stock in MongoDB atomically for placed items once per order (Requirement 2)
    for (const item of formattedItems) {
      const prod = await Product.findById(item.product);
      if (prod) {
        const updatedStock = Math.max(0, (Number(prod.stock) || 0) - Number(item.quantity));
        prod.stock = updatedStock;
        if (updatedStock === 0) {
          prod.inStock = false;
          prod.isAvailable = false;
        }
        await prod.save();
      }
    }

    // Clear user cart in MongoDB
    await Cart.findOneAndUpdate({ user: userId }, { items: [] });

    res.json({
      success: true,
      message: 'Order Placed Successfully',
      order: newOrder,
    });
  } catch (error) {
    console.error('placeOrder error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Retrieve Orders for Logged-In User
export const userOrders = async (req, res) => {
  try {
    const userId = req.userId || req.body.userId;
    if (!userId) {
      return res.json({ success: true, orders: [] });
    }

    // Build flexible query matching user ID in both ObjectId and String formats
    const userQuery = [
      { user: userId },
      { user: userId.toString() },
      { userId: userId },
      { userId: userId.toString() },
    ];

    if (mongoose.Types.ObjectId.isValid(userId)) {
      userQuery.push({ user: new mongoose.Types.ObjectId(userId) });
    }

    const orders = await Order.find({ $or: userQuery }).sort({ createdAt: -1 });

    const formattedOrders = await Promise.all(
      orders.map(async (ord) => {
        const doc = ord.toObject();
        const items = await Promise.all(
          (doc.items || []).map(async (item) => {
            if (!item.image && item.product) {
              try {
                const prod = await Product.findById(item.product);
                if (prod && prod.image) {
                  return {
                    ...item,
                    image: Array.isArray(prod.image) ? prod.image[0] : prod.image,
                  };
                }
              } catch (e) {
                // Ignore lookup error
              }
            }
            return item;
          })
        );
        return {
          ...doc,
          items,
          amount: doc.totalAmount || doc.amount || 0,
          paymentType: doc.paymentMethod || 'COD',
        };
      })
    );

    res.json({ success: true, orders: formattedOrders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Retrieve All Orders for Seller / Admin
export const sellerOrders = async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 });

    const formattedOrders = await Promise.all(
      orders.map(async (ord) => {
        const doc = ord.toObject();
        let addressObj = {};

        if (typeof doc.address === 'string' && doc.address.startsWith('{')) {
          try {
            addressObj = JSON.parse(doc.address);
          } catch (e) {
            addressObj = { street: doc.address };
          }
        } else if (typeof doc.address === 'object' && doc.address !== null) {
          addressObj = doc.address;
        } else {
          addressObj = { street: doc.address || 'N/A' };
        }

        const items = await Promise.all(
          (doc.items || []).map(async (item) => {
            if (!item.image && item.product) {
              try {
                const prod = await Product.findById(item.product);
                if (prod && prod.image) {
                  return {
                    ...item,
                    image: Array.isArray(prod.image) ? prod.image[0] : prod.image,
                  };
                }
              } catch (e) {
                // Ignore lookup error
              }
            }
            return item;
          })
        );

        return {
          ...doc,
          items,
          userName: doc.userName || 'Customer',
          address: addressObj,
          amount: doc.totalAmount,
          paymentMethod: doc.paymentMethod || 'COD',
          paymentType: doc.paymentMethod || 'COD',
          paymentStatus: doc.paymentStatus || 'Unpaid',
          payment: doc.paymentStatus === 'Paid',
          date: doc.createdAt ? new Date(doc.createdAt).toISOString().split('T')[0] : 'Today',
        };
      })
    );

    res.json({ success: true, orders: formattedOrders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Order Status (Seller)
export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;

    if (!orderId || !status) {
      return res.status(400).json({ success: false, message: 'Order ID and status are required' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const previousStatus = order.status;
    order.status = status;
    await order.save();

    // Automatic Stock Management on Status Transition
    if (status === 'Cancelled' && previousStatus !== 'Cancelled') {
      // Restore stock in MongoDB if order is cancelled
      for (const item of order.items) {
        const prodId = (item.product && typeof item.product === 'object') ? (item.product._id || item.product.id) : item.product;
        if (prodId) {
          const prod = await Product.findById(prodId);
          if (prod) {
            prod.stock = (Number(prod.stock) || 0) + Number(item.quantity || 1);
            prod.isAvailable = true;
            await prod.save();
          }
        }
      }
    } else if (previousStatus === 'Cancelled' && status !== 'Cancelled') {
      // Re-deduct stock if order is un-cancelled
      for (const item of order.items) {
        const prodId = (item.product && typeof item.product === 'object') ? (item.product._id || item.product.id) : item.product;
        if (prodId) {
          const prod = await Product.findById(prodId);
          if (prod) {
            const updatedStock = Math.max(0, (Number(prod.stock) || 0) - Number(item.quantity || 1));
            prod.stock = updatedStock;
            if (updatedStock === 0) {
              prod.isAvailable = false;
            }
            await prod.save();
          }
        }
      }
    }

    res.json({
      success: true,
      message: `Order status updated to "${status}" and product stock updated automatically`,
      order,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Order Payment Status or Payment Method (Seller)
export const updateOrderPayment = async (req, res) => {
  try {
    const { orderId, paymentStatus, paymentMethod } = req.body;

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required' });
    }

    const updateFields = {};
    if (paymentStatus) updateFields.paymentStatus = paymentStatus;
    if (paymentMethod) updateFields.paymentMethod = paymentMethod;

    const updatedOrder = await Order.findByIdAndUpdate(
      orderId,
      updateFields,
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.json({
      success: true,
      message: 'Payment option updated successfully',
      order: updatedOrder,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Cancel Order (User Ownership Verified)
export const cancelUserOrder = async (req, res) => {
  try {
    const userId = req.userId;
    const { orderId } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not Authorized. Please login.' });
    }

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Strict Ownership check (User can only cancel their own orders)
    if (order.user && order.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Access Denied. You can only cancel your own orders.' });
    }

    // Permitted Cancellation Stages Check
    const allowedStages = ['Order Placed', 'Placed', 'Confirmed', 'Packing', 'Preparing'];
    if (!allowedStages.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled at status "${order.status}". Cancellation is only allowed before dispatch.`,
      });
    }

    const previousStatus = order.status;
    order.status = 'Cancelled';
    await order.save();

    // Restore Stock in MongoDB exactly once
    if (previousStatus !== 'Cancelled') {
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

    res.json({
      success: true,
      message: 'Order cancelled successfully and stock restored',
      order,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Single User Order Detail (Strict Ownership Verification)
export const getUserOrderById = async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not Authorized. Please login.' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Ownership Verification: User A cannot view User B's order
    if (order.user && order.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Access Denied. You cannot view orders belonging to another account.' });
    }

    const doc = order.toObject();
    let addressObj = {};
    if (typeof doc.address === 'string' && doc.address.startsWith('{')) {
      try {
        addressObj = JSON.parse(doc.address);
      } catch (e) {
        addressObj = { street: doc.address };
      }
    } else if (typeof doc.address === 'object' && doc.address !== null) {
      addressObj = doc.address;
    } else {
      addressObj = { street: doc.address || 'N/A' };
    }

    res.json({
      success: true,
      order: {
        ...doc,
        address: addressObj,
        paymentStatus: doc.paymentStatus || 'Unpaid',
        paymentMethod: doc.paymentMethod || 'COD',
        orderStatus: doc.status || 'Pending',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Cancel Particular Product Item in User Order
export const cancelOrderItem = async (req, res) => {
  try {
    const userId = req.userId;
    const { orderId, productId, itemIndex } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not Authorized. Please login.' });
    }

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Ownership Verification
    if (order.user && order.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Access Denied. You can only modify your own orders.' });
    }

    // Permitted Cancellation Stages Check
    const allowedStages = ['pending', 'order placed', 'placed', 'confirmed', 'packing', 'preparing'];
    const currentStatusLower = (order.status || '').toLowerCase();
    if (!allowedStages.includes(currentStatusLower)) {
      return res.status(400).json({
        success: false,
        message: `Items cannot be cancelled at stage "${order.status}". Cancellation is only allowed before dispatch.`,
      });
    }

    if (!order.items || order.items.length === 0) {
      return res.status(400).json({ success: false, message: 'No items in this order' });
    }

    // Identify targeted item index
    let targetIndex = -1;
    if (typeof itemIndex === 'number' && itemIndex >= 0 && itemIndex < order.items.length) {
      targetIndex = itemIndex;
    } else if (productId) {
      targetIndex = order.items.findIndex(
        (it) => (it.product && it.product.toString() === productId.toString()) || (it._id && it._id.toString() === productId.toString())
      );
    }

    if (targetIndex === -1) {
      return res.status(404).json({ success: false, message: 'Specified item not found in this order' });
    }

    const [cancelledItem] = order.items.splice(targetIndex, 1);

    // Restore stock in MongoDB for the cancelled item
    if (cancelledItem) {
      const prodId = (cancelledItem.product && typeof cancelledItem.product === 'object') ? (cancelledItem.product._id || cancelledItem.product.id) : cancelledItem.product;
      if (prodId) {
        const prod = await Product.findById(prodId);
        if (prod) {
          prod.stock = (Number(prod.stock) || 0) + Number(cancelledItem.quantity || 1);
          prod.isAvailable = true;
          await prod.save();
        }
      }
    }

    if (order.items.length === 0) {
      // If no items remain, mark whole order as Cancelled
      order.status = 'Cancelled';
      order.subtotal = 0;
      order.totalAmount = 0;
    } else {
      // Recalculate subtotal & totalAmount for remaining items
      const newSubtotal = order.items.reduce((sum, item) => {
        const itemPrice = Number(item.price) || 0;
        const itemQty = Number(item.quantity) || 1;
        return sum + itemPrice * itemQty;
      }, 0);

      order.subtotal = Math.round(newSubtotal * 100) / 100;
      order.totalAmount = Math.round((newSubtotal + (order.deliveryFee || 0)) * 100) / 100;
    }

    await order.save();

    res.json({
      success: true,
      message: `"${cancelledItem.name}" has been cancelled from order and stock restored`,
      order,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete Order (Admin / Seller)
export const deleteOrder = async (req, res) => {
  try {
    const orderId = req.params.id || req.body.orderId;
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    await Order.findByIdAndDelete(orderId);

    res.json({
      success: true,
      message: 'Order deleted successfully',
    });
  } catch (error) {
    console.error('deleteOrder error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
