import React, { useState } from 'react';
import { assets } from '../../assets/assets';
import { useAppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';

const AddProduct = () => {
  const { addProductAction, categories: dbCategories, currency } = useAppContext();
  const [images, setImages] = useState([null, null, null, null]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [loading, setLoading] = useState(false);

  // Extract category names dynamically from MongoDB categories list
  const categoryOptions = Array.isArray(dbCategories)
    ? dbCategories.map((cat) => (typeof cat === 'string' ? cat : (cat.name || cat.text))).filter(Boolean)
    : [];

  const handleImageChange = (index, file) => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const updatedImages = [...images];
        updatedImages[index] = reader.result; // Data URL string
        setImages(updatedImages);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = (e, index) => {
    e.preventDefault();
    e.stopPropagation();
    const updatedImages = [...images];
    updatedImages[index] = null;
    setImages(updatedImages);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (Number(offerPrice) > Number(price)) {
      toast.error('Offer price cannot be higher than actual price');
      return;
    }

    setLoading(true);

    try {
      const validImages = images.filter((img) => img !== null);

      const productPayload = {
        name,
        description,
        category,
        subcategory: category,
        price: Number(price),
        offerPrice: offerPrice ? Number(offerPrice) : Number(price),
        stock: Number(stock || 10),
        images: validImages.length > 0 ? validImages : [assets.upload_area],
      };

      const success = await addProductAction(productPayload);

      if (success) {
        // Reset form
        setName('');
        setDescription('');
        setCategory('');
        setPrice('');
        setOfferPrice('');
        setStock('10');
        setImages([null, null, null, null]);
      }
    } catch {
      toast.error('Failed to add product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-6 bg-white min-h-screen">
      <form onSubmit={handleSubmit} className="md:p-8 p-4 space-y-5 max-w-lg">
        {/* Upload Image Section */}
        <div>
          <p className="text-base font-medium text-gray-800">Product Images</p>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            {images.map((image, index) => (
              <div key={index} className="relative group">
                <label htmlFor={`image${index}`} className="cursor-pointer block">
                  <input
                    onChange={(e) => handleImageChange(index, e.target.files[0])}
                    accept="image/*"
                    type="file"
                    id={`image${index}`}
                    hidden
                  />
                  <img
                    className="w-24 h-24 object-cover border border-gray-300 rounded-lg hover:opacity-80 transition bg-gray-50"
                    src={image || assets.upload_area}
                    alt={`upload preview ${index + 1}`}
                  />
                </label>
                {image && (
                  <button
                    type="button"
                    onClick={(e) => handleRemoveImage(e, index)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs shadow hover:bg-red-600 transition"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Product Name */}
        <div className="flex flex-col gap-1 max-w-md">
          <label className="text-base font-medium text-gray-800" htmlFor="product-name">
            Product Name
          </label>
          <input
            id="product-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Fresh Organic Apples"
            className="outline-none md:py-2.5 py-2 px-3 rounded border border-gray-300 focus:border-primary text-sm"
            required
          />
        </div>

        {/* Product Description */}
        <div className="flex flex-col gap-1 max-w-md">
          <label className="text-base font-medium text-gray-800" htmlFor="product-description">
            Product Description
          </label>
          <textarea
            id="product-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="outline-none md:py-2.5 py-2 px-3 rounded border border-gray-300 focus:border-primary resize-none text-sm"
            placeholder="Write product description here..."
            required
          ></textarea>
        </div>

        {/* Category Selection from MongoDB */}
        <div className="w-full flex flex-col gap-1 max-w-md">
          <label className="text-base font-medium text-gray-800" htmlFor="category">
            Category (From MongoDB)
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="outline-none md:py-2.5 py-2 px-3 rounded border border-gray-300 focus:border-primary text-sm bg-white cursor-pointer"
            required
          >
            <option value="">
              {categoryOptions.length > 0
                ? "Select Category"
                : "No categories found — please create one in Categories first"}
            </option>
            {categoryOptions.map((item, index) => (
              <option key={index} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* Pricing Inputs & Stock */}
        <div className="flex items-center gap-4 flex-wrap max-w-md">
          <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
            <label className="text-base font-medium text-gray-800" htmlFor="product-price">
              Price ({currency})
            </label>
            <input
              id="product-price"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              className="outline-none md:py-2.5 py-2 px-3 rounded border border-gray-300 focus:border-primary text-sm"
              required
            />
          </div>

          <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
            <label className="text-base font-medium text-gray-800" htmlFor="offer-price">
              Offer Price ({currency})
            </label>
            <input
              id="offer-price"
              type="number"
              min="0"
              step="0.01"
              value={offerPrice}
              onChange={(e) => setOfferPrice(e.target.value)}
              placeholder="0.00"
              className="outline-none md:py-2.5 py-2 px-3 rounded border border-gray-300 focus:border-primary text-sm"
            />
          </div>

          <div className="flex-1 flex flex-col gap-1 min-w-[100px]">
            <label className="text-base font-medium text-gray-800" htmlFor="product-stock">
              Stock Qty
            </label>
            <input
              id="product-stock"
              type="number"
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="10"
              className="outline-none md:py-2.5 py-2 px-3 rounded border border-gray-300 focus:border-primary text-sm"
              required
            />
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="px-8 py-2.5 bg-primary text-white font-medium text-sm rounded hover:bg-primary-dull transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'ADDING...' : 'ADD PRODUCT'}
        </button>
      </form>
    </div>
  );
};

export default AddProduct;