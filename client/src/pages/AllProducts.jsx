import React, { useMemo } from "react";
import { useAppContext } from "../context/AppContext";
import ProductCard from "../components/ProductCard";

const AllProducts = () => {
  const { products = [], searchQuery = "" } = useAppContext();

  // Fast & concise letter-by-letter product filter using useMemo
  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter(
      (p) =>
        p.inStock !== false &&
        (!query ||
          p.name?.toLowerCase().includes(query) ||
          p.category?.toLowerCase().includes(query) ||
          p.description?.toLowerCase().includes(query))
    );
  }, [products, searchQuery]);

  return (
    <div className="mt-12 pb-16 flex flex-col">
      {/* Heading */}
      <div className="flex flex-col items-start w-max">
        <h1 className="text-2xl md:text-3xl font-medium uppercase text-gray-800">
          All <span className="font-semibold text-primary">Products</span>
        </h1>
        <div className="w-16 h-1 bg-primary rounded-full mt-1.5"></div>
      </div>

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
          <p className="text-sm text-gray-400 mt-1">
            {searchQuery
              ? `No results matching "${searchQuery}". Try searching for something else.`
              : "Check back later for new inventory!"}
          </p>
        </div>
      )}
    </div>
  );
};

export default AllProducts;