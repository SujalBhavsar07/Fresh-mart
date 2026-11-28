import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { assets, getAssetUrl } from '../../assets/assets';
import toast from 'react-hot-toast';

const COLOR_PRESETS = [
  '#FEF6DA', // Soft Amber
  '#FEE0E0', // Soft Rose
  '#F0F5DE', // Soft Sage
  '#E1F5EC', // Soft Mint
  '#FEE6CD', // Soft Peach
  '#E0F6FE', // Soft Sky
  '#F1E3F9', // Soft Lavender
  '#FFF3E0', // Soft Orange
  '#E8F5E9', // Pale Green
  '#EDE7F6', // Pale Purple
];

const CategoryList = () => {
  const {
    categories: dbCategories,
    fetchCategories,
    addCategoryAction,
    updateCategoryAction,
    deleteCategoryAction,
  } = useAppContext();

  // Form states for creating new category
  const [name, setName] = useState('');
  const [image, setImage] = useState('');
  const [bgColor, setBgColor] = useState('#FEF6DA');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Table filtering and search
  const [searchTerm, setSearchTerm] = useState('');

  // Edit Modal state
  const [editCategory, setEditCategory] = useState(null);
  const [editForm, setEditForm] = useState({
    id: '',
    name: '',
    image: '',
    bgColor: '#FEF6DA',
    description: '',
  });
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete Confirmation Modal state
  const [deleteCategoryItem, setDeleteCategoryItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Image Upload Handler using FileReader (converts file to base64 Data URL)
  const handleImageFileChange = (e, target = 'create') => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size should be less than 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (target === 'create') {
        setImage(reader.result);
      } else {
        setEditForm((prev) => ({ ...prev, image: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Submit Add Category
  const handleAddCategory = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      toast.error('Please enter a category name');
      return;
    }

    // Client-side duplicate check against current categories list
    const isDuplicate = (dbCategories || []).some(
      (c) => (c.name || c.text || '').toLowerCase() === trimmedName.toLowerCase()
    );
    if (isDuplicate) {
      toast.error(`Category "${trimmedName}" already exists`);
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await addCategoryAction({
        name: trimmedName,
        text: trimmedName,
        path: trimmedName,
        image: image || '',
        bgColor: bgColor || '#FEF6DA',
        description: description.trim(),
      });

      if (success) {
        setName('');
        setImage('');
        setBgColor('#FEF6DA');
        setDescription('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (category) => {
    setEditCategory(category);
    setEditForm({
      id: category._id,
      name: category.name || category.text || '',
      image: category.image || '',
      bgColor: category.bgColor || '#FEF6DA',
      description: category.description || '',
    });
  };

  // Submit Edit Category
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editCategory) return;

    const trimmedName = editForm.name.trim();
    if (!trimmedName) {
      toast.error('Category name cannot be empty');
      return;
    }

    // Check duplicate if name is changing
    const isDuplicate = (dbCategories || []).some(
      (c) =>
        c._id !== editCategory._id &&
        (c.name || c.text || '').toLowerCase() === trimmedName.toLowerCase()
    );
    if (isDuplicate) {
      toast.error(`Another category with name "${trimmedName}" already exists`);
      return;
    }

    setIsUpdating(true);
    try {
      const success = await updateCategoryAction({
        id: editCategory._id,
        name: trimmedName,
        text: trimmedName,
        path: trimmedName,
        image: editForm.image,
        bgColor: editForm.bgColor,
        description: editForm.description.trim(),
      });

      if (success) {
        setEditCategory(null);
      }
    } finally {
      setIsUpdating(false);
    }
  };

  // Trigger Delete (Checks product assignment safety)
  const handleDeleteClick = (category) => {
    const productCount = category.productCount || 0;
    if (productCount > 0) {
      toast.error(
        `Cannot delete "${category.name}". ${productCount} product(s) are assigned to it. Reassign or remove those products first.`
      );
      return;
    }

    setDeleteCategoryItem(category);
  };

  // Confirm and Execute Delete
  const handleConfirmDelete = async () => {
    if (!deleteCategoryItem) return;

    setIsDeleting(true);
    try {
      const success = await deleteCategoryAction(deleteCategoryItem._id);
      if (success) {
        setDeleteCategoryItem(null);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  // Filter categories by search term across name, text, path, and description
  const filteredCategories = (dbCategories || []).filter((cat) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      String(cat.name || '').toLowerCase().includes(q) ||
      String(cat.text || '').toLowerCase().includes(q) ||
      String(cat.path || '').toLowerCase().includes(q) ||
      String(cat.description || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex-1 min-h-[90vh] bg-gray-50/50 p-4 sm:p-6 md:p-8">
      {/* Page Title & Overview */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Category Management</h1>
        <p className="text-sm text-gray-500 mt-1">
          Administrator-controlled dynamic product categories stored in MongoDB. Changes sync instantly across the store and product forms.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Add New Category Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 sm:p-6 sticky top-24">
            <h2 className="text-lg font-semibold text-gray-800 border-b pb-3 mb-4 flex items-center justify-between">
              <span>Add New Category</span>
              <span className="text-xs font-normal text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                Admin Control
              </span>
            </h2>

            <form onSubmit={handleAddCategory} className="space-y-4">
              {/* Category Name */}
              <div>
                <label htmlFor="category-name" className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Category Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="category-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Organic Veggies, Fresh Juices"
                  className="w-full px-3.5 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition"
                  required
                />
              </div>

              {/* Category Image Upload */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Category Image / Icon
                </label>
                <div className="flex items-center gap-4">
                  <div className="relative group w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg overflow-hidden flex items-center justify-center bg-gray-50 hover:border-primary transition cursor-pointer">
                    <label htmlFor="create-cat-image" className="cursor-pointer w-full h-full flex flex-col items-center justify-center">
                      <input
                        id="create-cat-image"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageFileChange(e, 'create')}
                      />
                      {image ? (
                        <img
                          src={getAssetUrl(image)}
                          alt="Preview"
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <div className="text-center p-1">
                          <img
                            src={assets.upload_area}
                            alt="Upload"
                            className="w-7 h-7 mx-auto opacity-60"
                          />
                          <span className="text-[10px] text-gray-500 block mt-0.5">Upload</span>
                        </div>
                      )}
                    </label>
                    {image && (
                      <button
                        type="button"
                        onClick={() => setImage('')}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] hover:bg-red-600 transition"
                        title="Remove image"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="text-xs text-gray-500 flex-1">
                    <p className="font-medium text-gray-700">Upload category icon</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      PNG, JPG, SVG, WebP up to 2MB. Converted to base64 Data URL.
                    </p>
                  </div>
                </div>
              </div>

              {/* Background Color Picker */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-gray-700 uppercase">
                    Card Background Color
                  </label>
                  <span className="text-xs font-mono text-gray-500">{bgColor}</span>
                </div>

                <div className="flex items-center gap-2 flex-wrap mb-2">
                  {COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setBgColor(color)}
                      className={`w-6 h-6 rounded-full border transition transform hover:scale-110 ${
                        bgColor === color ? 'ring-2 ring-primary ring-offset-1 scale-105 border-gray-400' : 'border-gray-200'
                      }`}
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))}
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-6 h-6 rounded-full border border-gray-300 cursor-pointer p-0 bg-transparent"
                    title="Choose custom color"
                  />
                </div>

                {/* Live Preview Badge */}
                <div
                  className="rounded-lg p-3 text-center border border-gray-200/60 shadow-2xs flex items-center justify-center gap-3"
                  style={{ backgroundColor: bgColor }}
                >
                  <img
                    src={getAssetUrl(image || assets.box_icon)}
                    alt="Preview"
                    className="w-10 h-10 object-contain"
                  />
                  <span className="font-semibold text-gray-800 text-sm">
                    {name || 'Category Name'}
                  </span>
                </div>
              </div>

              {/* Optional Description */}
              <div>
                <label htmlFor="category-desc" className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Description <span className="text-gray-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  id="category-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief note about this product category..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-primary resize-none"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-primary hover:bg-primary-dull text-white font-medium rounded-lg shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Saving Category...
                  </>
                ) : (
                  <>
                    <img src={assets.add_icon} alt="" className="w-4 h-4 invert brightness-0" />
                    Add Category
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Existing Categories Table */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Table Header & Search Filter */}
            <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gray-50/50">
              <div>
                <h2 className="text-base font-semibold text-gray-800">
                  Existing Categories ({dbCategories?.length || 0})
                </h2>
                <p className="text-xs text-gray-500">
                  Real-time categories stored in MongoDB
                </p>
              </div>

              <div className="w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Search categories..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-primary bg-white"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-center">Assigned Products</th>
                    <th className="px-4 py-3">Created Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                  {filteredCategories.length > 0 ? (
                    filteredCategories.map((cat) => {
                      const productCount = cat.productCount || 0;
                      const createdDate = cat.createdAt
                        ? new Date(cat.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : '—';

                      return (
                        <tr key={cat._id} className="hover:bg-gray-50/70 transition">
                          {/* Image & Name & Swatch */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div
                                className="w-12 h-12 rounded-lg p-1 flex items-center justify-center border border-gray-200 shrink-0"
                                style={{ backgroundColor: cat.bgColor || '#FEF6DA' }}
                              >
                                <img
                                  src={getAssetUrl(cat.image || assets.box_icon)}
                                  alt={cat.name}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                              <div>
                                <p className="font-semibold text-gray-800">{cat.name || cat.text}</p>
                                {cat.description && (
                                  <p className="text-xs text-gray-400 line-clamp-1">{cat.description}</p>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Assigned Products Count */}
                          <td className="px-4 py-3 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
                                productCount > 0
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {productCount} {productCount === 1 ? 'product' : 'products'}
                            </span>
                          </td>

                          {/* Created Date */}
                          <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                            {createdDate}
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {/* Edit Button */}
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(cat)}
                                className="px-2.5 py-1 text-xs font-medium text-primary bg-primary/10 hover:bg-primary/20 rounded transition cursor-pointer"
                              >
                                Edit
                              </button>

                              {/* Delete Button */}
                              <button
                                type="button"
                                onClick={() => handleDeleteClick(cat)}
                                className={`px-2.5 py-1 text-xs font-medium rounded transition cursor-pointer ${
                                  productCount > 0
                                    ? 'text-gray-400 bg-gray-100 hover:bg-gray-200'
                                    : 'text-red-600 bg-red-50 hover:bg-red-100'
                                }`}
                                title={
                                  productCount > 0
                                    ? `Cannot delete: ${productCount} product(s) assigned`
                                    : 'Delete category'
                                }
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="4" className="text-center py-12 px-4">
                        <div className="max-w-xs mx-auto text-gray-400">
                          <img
                            src={assets.box_icon}
                            alt="Empty"
                            className="w-12 h-12 mx-auto mb-3 opacity-30"
                          />
                          <p className="font-medium text-gray-600 text-sm">No categories found</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {searchTerm
                              ? 'No categories match your search keyword.'
                              : 'No categories currently exist in MongoDB. Use the form on the left to add your first category.'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Category Modal */}
      {editCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-100 animate-fadeIn">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-gray-800">Edit Category</h3>
                <p className="text-xs text-gray-500">Update category details stored in MongoDB</p>
              </div>
              <button
                type="button"
                onClick={() => setEditCategory(null)}
                className="text-gray-400 hover:text-gray-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              {/* Category Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Category Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-primary"
                  required
                />
                <p className="text-[11px] text-amber-600 mt-1">
                  Notice: Renaming will automatically update all assigned products in MongoDB.
                </p>
              </div>

              {/* Category Image */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Category Image
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 border rounded-lg p-1 flex items-center justify-center bg-gray-50 shrink-0">
                    <img
                      src={getAssetUrl(editForm.image || assets.box_icon)}
                      alt="Category Preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <label className="flex-1 cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageFileChange(e, 'edit')}
                    />
                    <span className="inline-block px-3 py-1.5 text-xs font-medium border border-gray-300 hover:border-primary rounded-md text-gray-700 transition">
                      Replace Image
                    </span>
                    <span className="block text-[11px] text-gray-400 mt-1">
                      Upload new image to replace current
                    </span>
                  </label>
                </div>
              </div>

              {/* Background Color */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-gray-700 uppercase">
                    Background Color
                  </label>
                  <span className="text-xs font-mono text-gray-500">{editForm.bgColor}</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setEditForm((prev) => ({ ...prev, bgColor: color }))}
                      className={`w-6 h-6 rounded-full border transition transform hover:scale-110 ${
                        editForm.bgColor === color ? 'ring-2 ring-primary ring-offset-1 scale-105 border-gray-400' : 'border-gray-200'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <input
                    type="color"
                    value={editForm.bgColor}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, bgColor: e.target.value }))}
                    className="w-6 h-6 rounded-full border border-gray-300 cursor-pointer p-0 bg-transparent"
                  />
                </div>
              </div>

              {/* Modal Action Buttons */}
              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditCategory(null)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-2 bg-primary hover:bg-primary-dull text-white rounded-lg text-sm font-medium transition cursor-pointer disabled:opacity-60 flex items-center gap-2"
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteCategoryItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-gray-100 text-center animate-fadeIn">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto text-xl font-bold">
              !
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Delete Category</h3>
              <p className="text-sm text-gray-500 mt-2">
                Are you sure you want to permanently delete category{' '}
                <span className="font-semibold text-gray-800">"{deleteCategoryItem.name}"</span> from MongoDB?
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteCategoryItem(null)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition cursor-pointer disabled:opacity-60"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete Category'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryList;
