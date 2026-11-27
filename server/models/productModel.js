import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => new mongoose.Types.ObjectId().toString(),
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: mongoose.Schema.Types.Mixed,
      default: '',
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    offerPrice: {
      type: Number,
      default: 0,
    },

    image: {
      type: mongoose.Schema.Types.Mixed,
      default: '',
    },

    category: {
      type: String,
      required: true,
    },

    subcategory: {
      type: String,
      default: 'General',
    },

    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 10,
    },

    unit: {
      type: String,
      default: 'piece',
    },

    seller: {
      type: mongoose.Schema.Types.Mixed,
      required: false,
    },

    sellerId: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    inStock: {
      type: Boolean,
      default: true,
    },

    bestseller: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model('Product', productSchema);

export default Product;