import React, { useEffect, useState } from "react";
import { useAppContext } from "../context/AppContext";
import { useParams, Link } from "react-router-dom";
import { assets, getAssetUrl } from "../assets/assets";
import ProductCard from "../components/ProductCard";

const ProductDetails = () => {
  // 1. Hooks & Context
  const { products = [], navigate, currency = "₹", addToCart } = useAppContext();
  const { id } = useParams();

  // 2. Local State
  const [thumbnail, setThumbnail] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);

  // 3. Find current product
  const product = products.find((item) => item._id === id);

  // 4. Effects
  useEffect(() => {
    if (products.length > 0 && product) {
      const filtered = products.filter(
        (item) => item.category === product.category && item._id !== id
      );
      setRelatedProducts(filtered.slice(0, 5));
    }
  }, [products, product, id]);

  useEffect(() => {
    if (product) {
      const initialImage = getAssetUrl(product.image);
      setThumbnail(initialImage);
      window.scrollTo(0, 0);
    }
  }, [product, id]);

  // Handle Missing or Loading Product State
  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4 mt-12">
        <p className="text-2xl font-medium text-gray-700 mb-2">
          Product Not Found
        </p>
        <p className="text-gray-500 mb-6 text-sm">
          The product you are looking for does not exist or has been removed.
        </p>
        <button
          onClick={() => {
            if (navigate) navigate("/products");
            window.scrollTo(0, 0);
          }}
          className="px-6 py-2.5 bg-primary text-white font-medium rounded hover:bg-primary-dull transition cursor-pointer text-sm"
        >
          Back to Products
        </button>
      </div>
    );
  }

  const rawImages = Array.isArray(product.image)
    ? product.image
    : product.image
    ? [product.image]
    : [];

  const imagesList = rawImages.map(getAssetUrl);

  const handleBuyNow = async () => {
    const success = await addToCart(product._id);
    if (success) {
      if (navigate) navigate("/cart");
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="mt-12 pb-16">
      {/* Breadcrumb Navigation */}
      <nav className="text-sm text-gray-500 mb-6 flex flex-wrap gap-1 items-center">
        <Link to="/" className="hover:text-primary transition">
          Home
        </Link>
        <span>/</span>
        <Link to="/products" className="hover:text-primary transition">
          Products
        </Link>
        <span>/</span>
        <Link
          to={`/products/${product.category?.toLowerCase() || "all"}`}
          className="hover:text-primary transition capitalize"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-primary font-medium truncate max-w-[200px] sm:max-w-xs">
          {product.name}
        </span>
      </nav>

      {/* Main Product Display */}
      <div className="flex flex-col md:flex-row gap-8 lg:gap-16">
        {/* Image Gallery Section */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 flex-1 max-w-xl">
          {/* Thumbnails */}
          {imagesList.length > 1 && (
            <div className="flex sm:flex-col gap-3 overflow-x-auto sm:overflow-y-auto max-h-[450px] scrollbar-none">
              {imagesList.map((image, index) => (
                <div
                  key={index}
                  onClick={() => setThumbnail(image)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 border rounded overflow-hidden cursor-pointer transition ${
                    thumbnail === image
                      ? "border-primary ring-1 ring-primary"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <img
                    src={image}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Main Thumbnail Display */}
          <div className="border border-gray-200 rounded-lg overflow-hidden flex-1 bg-gray-50 flex items-center justify-center min-h-[300px] sm:min-h-[400px] max-h-[500px]">
            <img
              src={thumbnail || assets.placeholder_icon}
              alt={product.name}
              className="w-full h-full object-cover max-h-[500px]"
            />
          </div>
        </div>

        {/* Product Details & Actions */}
        <div className="text-sm flex-1">
          <h1 className="text-2xl sm:text-3xl font-medium text-gray-800">
            {product.name}
          </h1>

          {/* Star Rating Display */}
          <div className="flex items-center gap-1 mt-2">
            {Array(5)
              .fill("")
              .map((_, i) => (
                <img
                  key={i}
                  src={i < 4 ? assets.star_icon : assets.star_dull_icon}
                  alt="star rating"
                  className="w-4 h-4"
                />
              ))}
            <span className="text-gray-500 text-xs ml-2">(4.0)</span>
          </div>

          {/* Pricing */}
          <div className="mt-6">
            {product.price && product.price > (product.offerPrice ?? 0) && (
              <p className="text-gray-400 line-through text-sm">
                MRP: {currency}
                {product.price}
              </p>
            )}
            <p className="text-2xl sm:text-3xl font-semibold text-gray-900 mt-1">
              {currency}
              {product.offerPrice ?? product.price}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              inclusive of all taxes
            </p>
          </div>

          <hr className="my-6 border-gray-200" />

          {/* Product Description */}
          <div className="space-y-2">
            <p className="text-base font-medium text-gray-800">
              About Product
            </p>
            {Array.isArray(product.description) ? (
              <ul className="list-disc pl-5 text-gray-600 space-y-1">
                {product.description.map((desc, index) => (
                  <li key={index}>{desc}</li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-600 leading-relaxed">
                {product.description || "No description available for this product."}
              </p>
            )}
          </div>

          {/* Call to Action Buttons */}
          <div className="flex items-center mt-8 gap-4">
            <button
              type="button"
              onClick={() => addToCart(product._id)}
              className="flex-1 py-3.5 px-4 cursor-pointer font-medium rounded-md bg-gray-100 text-gray-800 hover:bg-gray-200 transition text-center"
            >
              Add to Cart
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              className="flex-1 py-3.5 px-4 cursor-pointer font-medium rounded-md bg-primary text-white hover:bg-primary-dull transition text-center shadow-sm"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>

      {/* Related Products Section */}
      {relatedProducts.length > 0 && (
        <div className="flex flex-col items-center mt-20">
          <div className="flex flex-col items-center w-max mb-8">
            <h2 className="text-2xl sm:text-3xl font-medium text-gray-800">
              Related Products
            </h2>
            <div className="w-16 h-0.5 bg-primary rounded-full mt-1"></div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6 w-full">
            {relatedProducts.map((item, index) => (
              <ProductCard key={item._id || index} product={item} />
            ))}
          </div>

          <button
            onClick={() => {
              if (navigate) navigate("/products");
              window.scrollTo(0, 0);
            }}
            className="cursor-pointer px-10 py-2.5 mt-10 border border-primary text-primary font-medium rounded-md hover:bg-primary/5 transition"
          >
            See More
          </button>
        </div>
      )}
    </div>
  );
};

export default ProductDetails;