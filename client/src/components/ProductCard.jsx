import React from 'react'
import { assets, getAssetUrl } from '../assets/assets'
import { useAppContext } from '../context/AppContext'

const ProductCard = ({ product }) => {
  const {
    currency = '₹',
    addToCart,
    removeFromCart,
    cartItems = {},
    navigate
  } = useAppContext()

  if (!product) return null

  const handleNavigate = () => {
    if (product.category && product._id) {
      navigate(`/products/${encodeURIComponent(product.category.toLowerCase())}/${product._id}`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const productImage = getAssetUrl(product.image);

  const rating = Math.min(Math.max(product.rating || 4, 1), 5)
  const itemQuantity = cartItems[product._id] || 0

  return (
    <div
      onClick={handleNavigate}
      className="border border-gray-200 hover:border-gray-300 transition-all rounded-lg p-3 bg-white w-full max-w-[220px] flex flex-col justify-between cursor-pointer group shadow-xs hover:shadow-md"
    >
      {/* Product Image */}
      <div className="flex items-center justify-center h-36 w-full overflow-hidden p-2">
        <img
          className="group-hover:scale-105 transition-transform duration-300 max-h-full max-w-full object-contain"
          src={productImage}
          alt={product.name || "Product image"}
          loading="lazy"
        />
      </div>

      {/* Product Details */}
      <div className="mt-2 flex flex-col gap-1 text-xs text-gray-500">
        <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">
          {product.category || 'Grocery'}
        </p>

        <p className="text-gray-800 font-medium text-sm truncate w-full" title={product.name}>
          {product.name}
        </p>

        {/* Rating */}
        <div className="flex items-center gap-1 mt-0.5">
          <div className="flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <img
                key={i}
                className="w-3 h-3"
                src={i < rating ? assets.star_icon : assets.star_dull_icon}
                alt=""
              />
            ))}
          </div>
          <span className="text-[11px] text-gray-400">({rating})</span>
        </div>

        {/* Price + Cart Actions */}
        <div className="flex items-end justify-between mt-3 pt-1 border-t border-gray-50">
          <div>
            <span className="text-base md:text-lg font-bold text-primary">
              {currency}{product.offerPrice ?? product.price}
            </span>
            {product.offerPrice && product.price > product.offerPrice && (
              <span className="text-gray-400 text-xs line-through ml-1.5">
                {currency}{product.price}
              </span>
            )}
          </div>

          {/* Cart Button Container */}
          <div onClick={(e) => e.stopPropagation()}>
            {!itemQuantity ? (
              <button
                type="button"
                className="flex items-center justify-center gap-1 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 font-medium px-3 h-8 rounded-md cursor-pointer transition-colors text-xs"
                onClick={() => addToCart(product._id)}
              >
                <img
                  className="w-3.5 h-3.5"
                  src={assets.cart_icon}
                  alt=""
                />
                Add
              </button>
            ) : (
              /* Quantity Controls */
              <div className="flex items-center justify-between w-20 h-8 bg-primary text-white rounded-md font-semibold text-xs select-none shadow-xs">
                <button
                  type="button"
                  onClick={() => removeFromCart(product._id)}
                  className="w-6 h-full flex items-center justify-center hover:bg-black/10 rounded-l cursor-pointer"
                >
                  -
                </button>

                <span>{itemQuantity}</span>

                <button
                  type="button"
                  onClick={() => addToCart(product._id)}
                  className="w-6 h-full flex items-center justify-center hover:bg-black/10 rounded-r cursor-pointer"
                >
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductCard