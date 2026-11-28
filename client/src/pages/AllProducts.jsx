import React, { useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import ProductCard from "../components/ProductCard";
import { assets } from "../assets/assets";
import { matchesProductSearch } from "../utils/searchHelper";

const AllProducts = () => {
  const { products = [], categories: dbCategories = [], searchQuery = "", setSearchQuery } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();

  // Initialize search state from URL query parameter on first mount
  useEffect(() => {
    const urlQuery = searchParams.get("search") || searchParams.get("q");
    if (urlQuery && urlQuery !== searchQuery) {
      setSearchQuery(urlQuery);
    }
  }, []); // Run once on mount

  // Sync search state back to URL query parameter without loop
  useEffect(() => {
    const currentParam = searchParams.get("search") || searchParams.get("q") || "";
    if (searchQuery.trim() && searchQuery.trim() !== currentParam) {
      setSearchParams({ search: searchQuery.trim() }, { replace: true });
    } else if (!searchQuery.trim() && currentParam) {
      setSearchParams({}, { replace: true });
    }
  }, [searchQuery, searchParams, setSearchParams]);

  // Fast & accurate product filtering with synonym matching & stemming
  const filteredProducts = useMemo(() => {
    return (products || []).filter((p) => {
      if (p.isAvailable === false && (p.stock === 0 || p.stock === undefined)) return false;
      return matchesProductSearch(p, searchQuery, dbCategories);
    });
  }, [products, searchQuery, dbCategories]);

  const handleClear = () => {
    setSearchQuery("");
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="mt-8 md:mt-12 pb-16 flex flex-col">
      {/* Heading & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col items-start w-max">
          <h1 className="text-2xl md:text-3xl font-medium uppercase text-gray-800">
            All <span className="font-semibold text-primary">Products</span>
          </h1>
          <div className="w-16 h-1 bg-primary rounded-full mt-1.5"></div>
        </div>

        {/* In-page Search Bar */}
        <div className="relative w-full md:w-80">
          <input
            type="text"
            value={searchQuery || ""}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, veggies, fruits, drinks..."
            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-full text-sm outline-none focus:border-primary transition-colors bg-white shadow-xs"
            aria-label="Search all products"
          />
          <img
            src={assets.search_icon}
            alt="Search"
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50"
          />
          {searchQuery ? (
            <button
              onClick={handleClear}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 font-bold text-xs p-1 cursor-pointer"
              title="Clear search"
            >
              ✕
            </button>
          ) : null}
        </div>
      </div>

      {/* Filter Info Bar when search is active */}
      {searchQuery && (
        <div className="mt-5 flex items-center justify-between bg-primary/5 border border-primary/20 rounded-lg px-4 py-2.5 text-sm text-gray-700">
          <div>
            Showing results for <span className="font-semibold text-primary">"{searchQuery}"</span> ({filteredProducts.length} {filteredProducts.length === 1 ? "product" : "products"} found)
          </div>
          <button
            onClick={handleClear}
            className="text-xs text-primary hover:underline font-semibold cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Product Grid / Empty State */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-6 mt-8">
          {filteredProducts.map((product, index) => (
            <ProductCard
              key={product._id || index}
              product={product}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg font-medium text-gray-600">
            No products found
          </p>
          <p className="text-sm text-gray-400 mt-1 max-w-md">
            {searchQuery
              ? `No results matching "${searchQuery}". Try searching by category, brand name, or general keyword (e.g., "veggies", "milk", "fruits").`
              : "Check back later for new inventory!"}
          </p>
          {searchQuery && (
            <button
              onClick={handleClear}
              className="mt-4 px-5 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dull transition cursor-pointer"
            >
              Clear Search & View All Products
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AllProducts;
