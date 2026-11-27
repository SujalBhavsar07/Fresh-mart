import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      default: '',
      trim: true,
    },
    path: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      type: String,
      default: '',
    },
    bgColor: {
      type: String,
      default: '#FFFFFF',
    },
    description: {
      type: String,
      default: '',
    },
    status: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

categorySchema.pre('save', function (next) {
  if (!this.text) this.text = this.name || '';
  if (!this.path) this.path = this.name || '';
  next();
});

const Category = mongoose.model('Category', categorySchema);

export default Category;
