import React, { useCallback, useEffect, useState } from 'react'
import { useAppContext } from '../context/AppContext'
import { assets, getAssetUrl } from '../assets/assets'
import toast from 'react-hot-toast'

const Cart = () => {
  const {
    user,
    token,
    setShowUserLogin,
    setLoginModalMessage,
    products = [],
    currency = '₹',
    cartItems = {},
    removeFromCart,
    getCartCount,
    updateCartItem,
    navigate,
    getCartAmount,
    placeOrderAction,
  } = useAppContext()

  const [cartArray, setCartArray] = useState([])
  const [checkoutStep, setCheckoutStep] = useState('cart') // 'cart' or 'checkout'
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [placingOrder, setPlacingOrder] = useState(false)
  const [placedOrderDetails, setPlacedOrderDetails] = useState(null)

  // Customer Delivery Information Form State (Requirement 6)
  const [addressForm, setAddressForm] = useState({
    fullName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zipcode: '',
  })

  // Load existing user address from localStorage or user profile
  useEffect(() => {
    const saved = localStorage.getItem('userAddress')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setAddressForm((prev) => ({
          ...prev,
          fullName:
            parsed.fullName ||
            (parsed.firstName
              ? `${parsed.firstName || ''} ${parsed.lastName || ''}`.trim()
              : prev.fullName),
          phone: parsed.phone || prev.phone,
          street: parsed.street || parsed.completeAddress || prev.street,
          city: parsed.city || prev.city,
          state: parsed.state || prev.state,
          zipcode: parsed.zipcode || parsed.pinCode || prev.zipcode,
        }))
      } catch {
        // Ignored parsing error
      }
    } else if (user) {
      setAddressForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        phone: prev.phone || user.phone || '',
      }))
    }
  }, [user])

  const getCart = useCallback(() => {
    const tempArray = []

    for (const key in cartItems) {
      if (cartItems[key] > 0) {
        const product = products.find((item) => item._id === key)
        if (product) {
          tempArray.push({
            ...product,
            quantity: cartItems[key],
          })
        }
      }
    }

    setCartArray(tempArray)
  }, [cartItems, products])

  useEffect(() => {
    if (products.length > 0 && cartItems) {
      getCart()
    }
  }, [products, cartItems, getCart])

  // Calculation (Requirement 4 & 5): Subtotal + ₹50 Delivery Charge = Total Amount
  const subtotal = getCartAmount()
  const deliveryCharge = 50 // Fixed ₹50 delivery charge
  const totalAmount = subtotal > 0 ? subtotal + deliveryCharge : 0

  // Check if any cart item exceeds available stock
  const hasStockIssues = cartArray.some(
    (item) => item.quantity > (item.stock ?? 10) || item.stock <= 0 || item.inStock === false
  )

  const handleAddressChange = (e) => {
    const { name, value } = e.target
    setAddressForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  // Handle Proceed to Checkout button
  const handleProceedToCheckout = () => {
    if (!user && !token) {
      if (setLoginModalMessage) setLoginModalMessage("Please login or create an account to add products to your cart.");
      setShowUserLogin(true)
      return
    }

    if (cartArray.length === 0) {
      toast.error('Your cart is empty!')
      return
    }

    // Validate product stock before proceeding to checkout
    for (const item of cartArray) {
      const availStock = item.stock ?? 0
      if (availStock <= 0 || item.inStock === false) {
        toast.error(`"${item.name}" is out of stock. Please remove it from your cart.`);
        return
      }
      if (item.quantity > availStock) {
        toast.error(`Insufficient stock for "${item.name}". Only ${availStock} available.`);
        return
      }
    }

    setCheckoutStep('checkout')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Validate address form and confirm order
  const handleConfirmOrder = async (e) => {
    if (e) e.preventDefault()

    if (!user && !token) {
      if (setLoginModalMessage) setLoginModalMessage("Please login or create an account to place your order.");
      setShowUserLogin(true)
      return
    }

    if (cartArray.length === 0) {
      toast.error('Your cart is empty!')
      return
    }

    // Required Field Validations (Requirement 6)
    const { fullName, phone, street, city, state, zipcode } = addressForm

    if (!fullName.trim()) {
      toast.error('Please enter your Full Name')
      return
    }
    if (!phone.trim()) {
      toast.error('Please enter your Mobile Number')
      return
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '')
    if (cleanPhone.length < 10) {
      toast.error('Please enter a valid 10-digit Mobile Number')
      return
    }
    if (!street.trim()) {
      toast.error('Please enter your Complete Delivery Address')
      return
    }
    if (!city.trim()) {
      toast.error('Please enter your City')
      return
    }
    if (!state.trim()) {
      toast.error('Please enter your State')
      return
    }
    if (!zipcode.trim()) {
      toast.error('Please enter your PIN Code')
      return
    }
    const cleanPin = zipcode.replace(/[^0-9]/g, '')
    if (cleanPin.length !== 6) {
      toast.error('Please enter a valid 6-digit PIN Code')
      return
    }

    // Final Stock Check
    for (const item of cartArray) {
      const availStock = item.stock ?? 0
      if (item.quantity > availStock || availStock <= 0) {
        toast.error(`Cannot place order: "${item.name}" stock has changed (Available: ${availStock}).`);
        return
      }
    }

    // Save address for future orders
    localStorage.setItem('userAddress', JSON.stringify(addressForm))

    const orderPayload = {
      items: cartArray,
      address: {
        fullName: fullName.trim(),
        phone: cleanPhone,
        street: street.trim(),
        city: city.trim(),
        state: state.trim(),
        zipcode: cleanPin,
      },
      phone: cleanPhone,
      subtotal,
      deliveryFee: deliveryCharge,
      totalAmount,
      amount: totalAmount,
      paymentMethod: 'COD', // Only Cash on Delivery allowed (Requirement 5)
    }

    setPlacingOrder(true)
    try {
      const success = await placeOrderAction(orderPayload)
      if (success) {
        setPlacedOrderDetails({
          itemsCount: cartArray.reduce((acc, curr) => acc + curr.quantity, 0),
          totalAmount,
          address: `${fullName.trim()}, ${street.trim()}, ${city.trim()}, ${state.trim()} - ${cleanPin}`,
          phone: cleanPhone,
        })
        setOrderPlaced(true)
        toast.success('Order placed successfully with Cash on Delivery!')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } finally {
      setPlacingOrder(false)
    }
  }

  // 1. Login Required Screen
  if (!user && !token) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4 mt-12">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
          <img src={assets.cart_icon} alt="Cart" className="w-8 h-8 opacity-60" />
        </div>
        <p className="text-2xl font-semibold text-gray-800 mb-2">
          Login Required
        </p>
        <p className="text-gray-500 mb-6 text-sm max-w-sm">
          Please log in to your account to view your shopping cart, validate product availability, and place orders.
        </p>
        <button
          onClick={() => {
            if (setLoginModalMessage) setLoginModalMessage("Please login or create an account to view your cart.");
            setShowUserLogin(true);
          }}
          className="px-8 py-3 bg-primary text-white font-medium rounded-full hover:bg-primary-dull transition cursor-pointer text-sm shadow-md"
        >
          Login / Sign Up
        </button>
      </div>
    )
  }

  // 2. Order Success Screen
  if (orderPlaced) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] text-center px-4 py-12">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-5 text-green-600 shadow-sm animate-bounce">
          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-3xl font-bold text-gray-800 mb-2">
          Order Placed Successfully!
        </h2>
        <p className="text-gray-600 max-w-md text-sm mb-6">
          Thank you for ordering with us. Your food items have been reserved, stock updated, and our kitchen has started preparing your order.
        </p>

        {placedOrderDetails && (
          <div className="w-full max-w-md bg-gray-50 border border-gray-200 rounded-2xl p-6 text-left mb-8 space-y-3 text-xs md:text-sm">
            <div className="flex justify-between pb-2 border-b border-gray-200">
              <span className="text-gray-500 font-medium">Payment Method:</span>
              <span className="font-bold text-gray-800">Cash on Delivery (COD)</span>
            </div>
            <div className="flex justify-between pb-2 border-b border-gray-200">
              <span className="text-gray-500 font-medium">Total Amount Payable:</span>
              <span className="font-bold text-primary text-base">₹{placedOrderDetails.totalAmount.toFixed(2)}</span>
            </div>
            <div className="pt-1">
              <span className="text-gray-500 font-medium block mb-1">Delivery Address:</span>
              <p className="text-gray-800 font-medium">{placedOrderDetails.address}</p>
              <p className="text-gray-500 text-xs mt-0.5">Phone: {placedOrderDetails.phone}</p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={() => {
              setOrderPlaced(false)
              setCheckoutStep('cart')
              navigate('/my-orders')
            }}
            className="px-6 py-3 border border-primary text-primary hover:bg-primary/5 font-semibold rounded-xl text-sm transition cursor-pointer"
          >
            View My Orders
          </button>
          <button
            onClick={() => {
              setOrderPlaced(false)
              setCheckoutStep('cart')
              navigate('/products')
              window.scrollTo(0, 0)
            }}
            className="px-6 py-3 bg-primary text-white hover:bg-primary-dull font-semibold rounded-xl text-sm transition cursor-pointer shadow-md"
          >
            Continue Ordering Food
          </button>
        </div>
      </div>
    )
  }

  // 3. Empty Cart Screen
  if (cartArray.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <img src={assets.cart_icon} alt="Empty Cart" className="w-8 h-8 opacity-40" />
        </div>
        <p className="text-2xl font-semibold text-gray-700 mb-2">
          Your shopping cart is empty
        </p>
        <p className="text-gray-500 mb-6 text-sm max-w-sm">
          Browse our delicious menu, choose your favorite food items, and add them to your cart.
        </p>
        <button
          onClick={() => {
            navigate('/products')
            window.scrollTo(0, 0)
          }}
          className="px-8 py-3 bg-primary text-white font-medium rounded-full hover:bg-primary-dull transition cursor-pointer text-sm shadow-md"
        >
          Explore Food Menu
        </button>
      </div>
    )
  }

  return (
    <div className="mt-8 pb-16">
      {/* Checkout Progress Stepper */}
      <div className="flex items-center justify-center gap-3 mb-8">
        <button
          onClick={() => setCheckoutStep('cart')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
            checkoutStep === 'cart'
              ? 'bg-primary text-white shadow-sm'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <span>1</span>
          <span>Shopping Cart</span>
        </button>

        <span className="w-8 h-0.5 bg-gray-300"></span>

        <button
          onClick={handleProceedToCheckout}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
            checkoutStep === 'checkout'
              ? 'bg-primary text-white shadow-sm'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <span>2</span>
          <span>Checkout & Address</span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-10">
        {/* Left Side: Cart Items OR Address & Order Review */}
        <div className="flex-1">
          {checkoutStep === 'cart' ? (
            /* STEP 1: CART ITEMS & STOCK VALIDATION */
            <div>
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-2xl font-bold text-gray-800">
                  Shopping Cart{' '}
                  <span className="text-xs text-primary font-semibold ml-2">
                    ({getCartCount()} {getCartCount() === 1 ? 'Item' : 'Items'})
                  </span>
                </h1>
              </div>

              {hasStockIssues && (
                <div className="p-3 mb-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span>Some items in your cart exceed available stock. Please adjust quantities to proceed.</span>
                </div>
              )}

              <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="grid grid-cols-[3fr_1.5fr_1fr] text-gray-500 text-xs font-bold uppercase tracking-wider py-3.5 px-6 bg-gray-50 border-b border-gray-200">
                  <p>Product</p>
                  <p className="text-center">Subtotal</p>
                  <p className="text-center">Remove</p>
                </div>

                <div className="divide-y divide-gray-100 px-6">
                  {cartArray.map((product) => {
                    const itemPrice = product.offerPrice ?? product.price ?? 0
                    const productImage = getAssetUrl(product.image)
                    const availStock = product.stock ?? 0
                    const isExceedingStock = product.quantity > availStock
                    const isOutOfStock = availStock <= 0 || product.inStock === false

                    return (
                      <div
                        key={product._id}
                        className="grid grid-cols-[3fr_1.5fr_1fr] items-center py-4 gap-4"
                      >
                        {/* Product Info & Quantity Controls */}
                        <div className="flex items-center gap-4">
                          <div
                            onClick={() => {
                              navigate(`/products/${product.category?.toLowerCase() || 'all'}/${product._id}`)
                              window.scrollTo(0, 0)
                            }}
                            className="w-16 h-16 md:w-20 md:h-20 flex-shrink-0 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 cursor-pointer"
                          >
                            <img
                              className="w-full h-full object-cover"
                              src={productImage}
                              alt={product.name}
                            />
                          </div>

                          <div className="space-y-1">
                            <p
                              onClick={() => {
                                navigate(`/products/${product.category?.toLowerCase() || 'all'}/${product._id}`)
                                window.scrollTo(0, 0)
                              }}
                              className="font-bold text-gray-800 text-sm md:text-base hover:text-primary transition cursor-pointer line-clamp-1"
                            >
                              {product.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              Unit Price: <span className="font-semibold text-gray-700">{currency}{itemPrice}</span>
                            </p>

                            {/* Stock Indicator Badge */}
                            <div className="pt-0.5">
                              {isOutOfStock ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                                  Out of Stock
                                </span>
                              ) : isExceedingStock ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                                  Exceeds Stock (Only {availStock} available)
                                </span>
                              ) : availStock <= 5 ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                                  Low Stock: {availStock} available
                                </span>
                              ) : (
                                <span className="text-[11px] text-green-600 font-medium">
                                  In Stock ({availStock} units)
                                </span>
                              )}
                            </div>

                            {/* Quantity Controls with Stock Validation */}
                            <div className="flex items-center gap-2 pt-1.5">
                              <span className="text-xs text-gray-500 font-medium">Qty:</span>
                              <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-white">
                                <button
                                  onClick={() => updateCartItem(product._id, product.quantity - 1)}
                                  className="px-2.5 py-1 text-xs font-bold text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                                  title="Decrease quantity"
                                >
                                  -
                                </button>
                                <span className="px-3 py-1 text-xs font-bold text-gray-800 border-x border-gray-200">
                                  {product.quantity}
                                </span>
                                <button
                                  onClick={() => {
                                    if (product.quantity + 1 > availStock) {
                                      toast.error(`Cannot add more. Only ${availStock} available in stock.`);
                                      return;
                                    }
                                    updateCartItem(product._id, product.quantity + 1);
                                  }}
                                  disabled={product.quantity >= availStock}
                                  className="px-2.5 py-1 text-xs font-bold text-gray-600 hover:bg-gray-100 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  title="Increase quantity"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Line Subtotal */}
                        <div className="text-center font-bold text-gray-800 text-sm md:text-base">
                          {currency}{(itemPrice * product.quantity).toFixed(2)}
                        </div>

                        {/* Remove Action */}
                        <div className="text-center">
                          <button
                            onClick={() => removeFromCart(product._id)}
                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer inline-flex items-center justify-center"
                            title="Remove item"
                          >
                            <img src={assets.remove_icon} alt="remove" className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <button
                  onClick={() => {
                    navigate('/products')
                    window.scrollTo(0, 0)
                  }}
                  className="inline-flex items-center gap-2 text-primary text-xs font-semibold hover:underline cursor-pointer"
                >
                  &larr; Continue Adding Food Items
                </button>
              </div>
            </div>
          ) : (
            /* STEP 2: CUSTOMER DELIVERY ADDRESS FORM & ORDER REVIEW (Requirement 6) */
            <div className="space-y-6">
              {/* Back to Cart Bar */}
              <button
                onClick={() => setCheckoutStep('cart')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-primary transition cursor-pointer"
              >
                &larr; Back to Cart Items
              </button>

              {/* Delivery Address Form Card */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Customer Delivery Address</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Please provide accurate delivery information for your food order</p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Required Details
                  </span>
                </div>

                <form onSubmit={handleConfirmOrder} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="fullName"
                        value={addressForm.fullName}
                        onChange={handleAddressChange}
                        placeholder="e.g. John Doe"
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:border-primary transition"
                        required
                      />
                    </div>

                    {/* Mobile Number */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Mobile Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={addressForm.phone}
                        onChange={handleAddressChange}
                        placeholder="10-digit mobile number"
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:border-primary transition"
                        required
                      />
                    </div>
                  </div>

                  {/* Complete Address */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Complete Address (House/Flat No, Building, Street, Area) <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      name="street"
                      rows="2"
                      value={addressForm.street}
                      onChange={handleAddressChange}
                      placeholder="e.g. Flat 402, Green Valley Apartments, MG Road"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:border-primary transition resize-none"
                      required
                    ></textarea>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* City */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        City <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="city"
                        value={addressForm.city}
                        onChange={handleAddressChange}
                        placeholder="City / Town"
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:border-primary transition"
                        required
                      />
                    </div>

                    {/* State */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        State <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="state"
                        value={addressForm.state}
                        onChange={handleAddressChange}
                        placeholder="State"
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:border-primary transition"
                        required
                      />
                    </div>

                    {/* PIN Code */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        PIN Code <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="zipcode"
                        maxLength="6"
                        value={addressForm.zipcode}
                        onChange={handleAddressChange}
                        placeholder="6-digit PIN code"
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:border-primary transition"
                        required
                      />
                    </div>
                  </div>
                </form>
              </div>

              {/* Order Review Section (Requirement 6: Allow customers to review before confirming) */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                <h3 className="text-lg font-bold text-gray-800 pb-3 border-b border-gray-100">
                  Review Your Order Items
                </h3>
                <div className="divide-y divide-gray-100 mt-3 max-h-60 overflow-y-auto pr-2">
                  {cartArray.map((item) => (
                    <div key={item._id} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                      <div className="flex items-center gap-3">
                        <img
                          src={getAssetUrl(item.image)}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover border border-gray-200"
                        />
                        <div>
                          <p className="font-semibold text-gray-800 line-clamp-1">{item.name}</p>
                          <p className="text-gray-500 text-xs">Qty: {item.quantity} × {currency}{item.offerPrice ?? item.price}</p>
                        </div>
                      </div>
                      <span className="font-bold text-gray-800">
                        {currency}{((item.offerPrice ?? item.price) * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Order Summary Sidebar (Fixed Calculation: Subtotal + ₹50 Delivery Charge = Total Amount) */}
        <div className="w-full lg:w-[380px] flex-shrink-0">
          <div className="bg-white p-6 border border-gray-200 rounded-2xl shadow-sm sticky top-6 space-y-5">
            <h2 className="text-xl font-bold text-gray-800">Order Summary</h2>
            <hr className="border-gray-100" />

            {/* Payment Method Section: ONLY CASH ON DELIVERY (Requirement 5) */}
            <div>
              <p className="text-xs font-bold uppercase text-gray-600 tracking-wider mb-2">
                Payment Method
              </p>
              <div className="p-3.5 border-2 border-primary bg-primary/5 rounded-xl flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center flex-shrink-0 font-bold text-xs shadow-sm">
                  COD
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-800">Cash on Delivery (COD)</p>
                  <p className="text-xs text-gray-500 mt-0.5">Pay with cash when your food arrives at your doorstep</p>
                </div>
              </div>
            </div>

            {/* Price Breakdown Calculation */}
            <div className="text-gray-600 space-y-3 text-sm pt-2">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Cart Subtotal</span>
                <span className="font-semibold text-gray-800">
                  {currency}{subtotal.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-500">Delivery Charge (Fixed)</span>
                <span className="font-semibold text-primary">
                  {currency}{deliveryCharge.toFixed(2)}
                </span>
              </div>

              {/* Exact Formula Display */}
              <div className="p-2.5 bg-gray-50 rounded-lg text-[11px] text-gray-600 border border-gray-200 text-center font-medium">
                Calculation: {currency}{subtotal.toFixed(2)} + {currency}{deliveryCharge} Delivery Charge
              </div>

              <div className="flex justify-between items-center text-base font-bold text-gray-900 pt-3 border-t border-gray-200">
                <span>Total Amount:</span>
                <span className="text-lg text-primary">
                  {currency}{totalAmount.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            {checkoutStep === 'cart' ? (
              <button
                onClick={handleProceedToCheckout}
                disabled={hasStockIssues || cartArray.length === 0}
                className="w-full py-3.5 bg-primary text-white font-bold rounded-xl hover:bg-primary-dull transition text-sm uppercase tracking-wider cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Proceed to Checkout &rarr;
              </button>
            ) : (
              <div className="space-y-2.5">
                <button
                  onClick={handleConfirmOrder}
                  disabled={placingOrder || hasStockIssues}
                  className="w-full py-3.5 bg-primary text-white font-bold rounded-xl hover:bg-primary-dull transition text-sm uppercase tracking-wider cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {placingOrder ? "Placing Order..." : "Confirm Order (Cash on Delivery)"}
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutStep('cart')}
                  className="w-full py-2.5 text-xs font-semibold text-gray-500 hover:text-gray-800 transition cursor-pointer"
                >
                  &larr; Modify Cart Items
                </button>
              </div>
            )}

            <div className="pt-2 text-center text-[11px] text-gray-400">
              Fresh Food Guarantee • 100% Cash on Delivery
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Cart
