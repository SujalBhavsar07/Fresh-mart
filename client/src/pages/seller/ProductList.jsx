import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { getAssetUrl } from '../../assets/assets';

const ProductList = () => {
  const { products, categories: dbCategories, currency, toggleStockAction, deleteProductAction, updateProductAction } = useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Extract category names dynamically from MongoDB categories list
  const categoryOptions = Array.isArray(dbCategories)
    ? dbCategories.map((cat) => (typeof cat === 'string' ? cat : (cat.name || cat.text))).filter(Boolean)
    : [];

  // Edit Modal State
  const [editProduct, setEditProduct] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    category: '',
    price: '',
    offerPrice: '',
    stock: '',
  });

  const handleOpenEdit = (product) => {
    setEditProduct(product);
    setEditForm({
      id: product._id,
      name: product.name || '',
      category: product.category || categoryOptions[0] || '',
      price: product.price || '',
      offerPrice: product.offerPrice ?? product.price ?? '',
      stock: product.stock ?? 10,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editProduct) return;

    await updateProductAction({
      id: editProduct._id,
      name: editForm.name,
      category: editForm.category,
      price: Number(editForm.price),
      offerPrice: Number(editForm.offerPrice || editForm.price),
      stock: Number(editForm.stock),
    });

    setEditProduct(null);
  };

  // Filter products by search term AND selected MongoDB category
  const filteredProducts = (products || []).filter((product) => {
    const matchesSearch =
      product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === 'All' ||
      product.category?.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex-1 py-10 flex flex-col justify-between">
      <div className="w-full md:p-10 p-4">
        {/* Header and Category Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 gap-3 max-w-5xl">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Admin Product & Stock Management ({filteredProducts.length})</h2>
            <p className="text-xs text-gray-500">Live stock quantities managed directly in MongoDB database</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Filter Dropdown */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 border border-gray-300 rounded text-sm outline-none focus:border-primary bg-white cursor-pointer"
            >
              <option value="All">All Categories</option>
              {categoryOptions.map((cat, idx) => (
                <option key={idx} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {/* Search Input */}
            <input
              type="text"
              placeholder="Search product name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-1.5 border border-gray-300 rounded text-sm outline-none focus:border-primary w-full sm:w-56"
            />
          </div>
        </div>

        {/* Product Table Container */}
        <div className="flex flex-col items-center max-w-5xl w-full overflow-x-auto rounded-md bg-white border border-gray-200 shadow-sm">
          <table className="w-full text-left border-collapse min-w-[650px]">
            <thead className="text-gray-900 text-sm bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Image & Name</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold text-center">Available Stock</th>
                <th className="px-4 py-3 font-semibold text-center">Status</th>
                <th className="px-4 py-3 font-semibold text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="text-sm text-gray-600 divide-y divide-gray-200">
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => {
                  const productImage = getAssetUrl(product.image);
                  const isStock = product.inStock !== false && product.isAvailable !== false && (product.stock || 0) > 0;

                  return (
                    <tr
                      key={product._id}
                      className="hover:bg-gray-50/70 transition-colors"
                    >
                      {/* Image & Name */}
                      <td className="px-4 py-3 flex items-center space-x-3">
                        <div className="border border-gray-200 rounded overflow-hidden flex-shrink-0 w-12 h-12 bg-gray-50">
                          <img
                            src={productImage}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="font-medium text-gray-800 line-clamp-1">
                          {product.name}
                        </span>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {product.category}
                      </td>

                      {/* Price */}
                      <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">
                        {currency}
                        {product.offerPrice ?? product.price ?? 0}
                      </td>

                      {/* Stock Quantity */}
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          <span className="font-bold text-gray-800 text-sm">
                            {product.stock ?? 0} units
                          </span>
                          {(product.stock ?? 0) <= 0 || !isStock ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                              Out of Stock
                            </span>
                          ) : (product.stock ?? 0) <= 5 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                              Low Stock ({product.stock})
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">
                              In Stock
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status Toggle Switch */}
                      <td className="px-4 py-3 text-center">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={isStock}
                            onChange={() => toggleStockAction(product._id)}
                          />
                          <div className="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-primary transition-colors duration-200"></div>
                          <span className="dot absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform duration-200 ease-in-out peer-checked:translate-x-5"></span>
                        </label>
                      </td>

                      {/* Action Edit & Delete Buttons */}
                      <td className="px-4 py-3 text-center whitespace-nowrap space-x-2">
                        <button
                          onClick={() => handleOpenEdit(product)}
                          className="text-blue-600 hover:text-blue-800 font-medium text-xs border border-blue-200 hover:border-blue-400 px-2.5 py-1 rounded transition cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteProductAction(product._id)}
                          className="text-red-500 hover:text-red-700 font-medium text-xs border border-red-200 hover:border-red-400 px-2.5 py-1 rounded transition cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-gray-400">
                    No products found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Product Modal */}
      {editProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-100"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-semibold text-gray-800">Edit Product</h3>
              <button
                type="button"
                onClick={() => setEditProduct(null)}
                className="text-gray-400 hover:text-gray-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Product Name
              </label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm outline-none focus:border-primary bg-white cursor-pointer"
                required
              >
                {categoryOptions.map((cat, idx) => (
                  <option key={idx} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Price ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm outline-none focus:border-primary"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Offer Price ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.offerPrice}
                  onChange={(e) => setEditForm({ ...editForm, offerPrice: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Stock Quantity
              </label>
              <input
                type="number"
                min="0"
                value={editForm.stock}
                onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm outline-none focus:border-primary"
                required
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t">
              <button
                type="button"
                onClick={() => setEditProduct(null)}
                className="px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-primary hover:bg-primary-dull rounded transition cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ProductList;