import React from "react";
import { useAppContext } from "../context/AppContext";
import { useParams, Link, useNavigate } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { matchesProductSearch } from "../utils/searchHelper";

const ProductCategory = () => {
  const { products = [], categories: dbCategories = [], searchQuery = "", setSearchQuery } = useAppContext();
  const { category = "" } = useParams();
  const navigate = useNavigate();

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

  // Filter products belonging to this category
  const categoryProducts = (products || []).filter((product) => {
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

  // Filter within category if searchQuery is set using robust search engine
  const filteredProducts = categoryProducts.filter((p) => {
    if (p.isAvailable === false && (p.stock === 0 || p.stock === undefined)) return false;
    return matchesProductSearch(p, searchQuery, dbCategories);
  });

  // Fallback title formatting if searchCategory is not found directly
  const categoryTitle =
    searchCategory?.text ||
    searchCategory?.name ||
    category.replace(/-/g, " ");

  return (
    <div className="mt-8 md:mt-12 pb-16">
      {/* Category Heading */}
      <div className="flex flex-col items-start w-max mb-6">
        <h1 className="text-2xl md:text-3xl font-medium uppercase tracking-wide">
          {categoryTitle}
        </h1>
        <div className="w-16 h-0.5 bg-primary rounded-full mt-1"></div>
      </div>

      {/* Filter Info Bar when search is active within category */}
      {searchQuery && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-primary/5 border border-primary/20 rounded-lg px-4 py-2.5 text-sm text-gray-700">
          <div>
            Showing results for <span className="font-semibold text-primary">"{searchQuery}"</span> in {categoryTitle} ({filteredProducts.length} {filteredProducts.length === 1 ? "product" : "products"} found)
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/products?search=${encodeURIComponent(searchQuery)}`)}
              className="text-xs text-primary hover:underline font-semibold cursor-pointer"
            >
              Search all products →
            </button>
            <button
              onClick={() => setSearchQuery("")}
              className="text-xs text-gray-500 hover:text-gray-800 underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center px-4">
          <p className="text-xl md:text-2xl font-medium text-gray-700 mb-2">
            {searchQuery ? `No products matching "${searchQuery}" in ${categoryTitle}` : `No products found in this category`}
          </p>
          <p className="text-gray-500 mb-6 text-sm">
            {searchQuery ? "Try searching across all products or clear your search." : "Check back later or browse other available categories."}
          </p>
          <div className="flex items-center gap-3">
            {searchQuery ? (
              <>
                <button
                  onClick={() => navigate(`/products?search=${encodeURIComponent(searchQuery)}`)}
                  className="px-6 py-2.5 bg-primary text-white font-medium rounded hover:bg-primary-dull transition text-sm cursor-pointer"
                >
                  Search Across Entire Store
                </button>
                <button
                  onClick={() => setSearchQuery("")}
                  className="px-5 py-2.5 border border-gray-300 text-gray-700 font-medium rounded hover:bg-gray-50 transition text-sm cursor-pointer"
                >
                  Clear Search
                </button>
              </>
            ) : (
              <Link
                to="/products"
                className="px-6 py-2.5 bg-primary text-white font-medium rounded hover:bg-primary-dull transition text-sm"
              >
                Browse All Products
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductCategory;
