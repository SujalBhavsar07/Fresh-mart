import React from "react";
import { useAppContext } from "../context/AppContext";
import { useParams, Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";

const ProductCategory = () => {
  const { products = [], categories: dbCategories = [] } = useAppContext();
  const { category = "" } = useParams();

  const currentCategorySlug = (category || "").toLowerCase().trim();

  // Find metadata for category title from DB categories
  const searchCategory = (dbCategories || []).find(
    (item) =>
      item.path?.toLowerCase() === currentCategorySlug ||
      item.text?.toLowerCase() === currentCategorySlug ||
      item.name?.toLowerCase() === currentCategorySlug ||
      item.path?.toLowerCase().replace(/\s+/g, '-') === currentCategorySlug ||
      item.text?.toLowerCase().replace(/\s+/g, '-') === currentCategorySlug ||
      item.name?.toLowerCase().replace(/\s+/g, '-') === currentCategorySlug
  );

  // Filter products by category
  const filteredProducts = products.filter((product) => {
    const prodCat = product.category?.toLowerCase()?.trim();
    if (!prodCat) return false;

    if (prodCat === currentCategorySlug) return true;
    if (prodCat.replace(/\s+/g, '-') === currentCategorySlug) return true;

    if (searchCategory) {
      if (prodCat === searchCategory.name?.toLowerCase()?.trim()) return true;
      if (prodCat === searchCategory.path?.toLowerCase()?.trim()) return true;
      if (prodCat === searchCategory.text?.toLowerCase()?.trim()) return true;
    }

    return false;
  });

  // Fallback title formatting if searchCategory is not found directly
  const categoryTitle =
    searchCategory?.text ||
    searchCategory?.name ||
    category.replace(/-/g, " ");

  return (
    <div className="mt-12 pb-16">
      {/* Category Heading */}
      <div className="flex flex-col items-start w-max mb-8">
        <h1 className="text-2xl md:text-3xl font-medium uppercase tracking-wide">
          {categoryTitle}
        </h1>
        <div className="w-16 h-0.5 bg-primary rounded-full mt-1"></div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
          <p className="text-xl md:text-2xl font-medium text-gray-700 mb-2">
            No products found in this category
          </p>
          <p className="text-gray-500 mb-6 text-sm">
            Check back later or browse other available categories.
          </p>
          <Link
            to="/products"
            className="px-6 py-2.5 bg-primary text-white font-medium rounded hover:bg-primary-dull transition text-sm"
          >
            Browse All Products
          </Link>
        </div>
      )}
    </div>
  );
};

export default ProductCategory;
