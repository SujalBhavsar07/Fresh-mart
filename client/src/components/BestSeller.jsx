import React, { useMemo } from 'react'
import ProductCard from './ProductCard'
import { useAppContext } from '../context/AppContext'

const BestSeller = () => {
  const { products } = useAppContext()

  // Filter products that are in stock AND marked as bestseller (or fallback to top items)
  const bestSellers = useMemo(() => {
    if (!products || !Array.isArray(products)) return []

    return products
      .filter((product) => product.inStock && (product.bestseller || product.isBestSeller))
      .slice(0, 5)
  }, [products])

  // Fallback: If no products marked as bestseller, show first 5 in-stock products
  const displayProducts = bestSellers.length > 0 
    ? bestSellers 
    : (products || []).filter((p) => p.inStock).slice(0, 5)

  if (!displayProducts.length) {
    return null // Don't render empty container if products aren't available yet
  }

  return (
    <div className="mt-12 sm:mt-16 w-full">
      <div className="flex flex-col items-start gap-1">
        <h2 className="text-xl sm:text-2xl md:text-3xl font-medium text-gray-800">
          Best Sellers
        </h2>
        <p className="text-xs sm:text-sm text-gray-500">
          Explore our most popular products loved by customers.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-5 lg:gap-6 mt-5 sm:mt-6">
        {displayProducts.map((product, index) => (
          <ProductCard
            key={product._id ?? `bestseller-${index}`}
            product={product}
          />
        ))}
      </div>
    </div>
  )
}

export default BestSeller