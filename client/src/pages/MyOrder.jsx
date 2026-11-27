import React, { useEffect, useState, useCallback } from "react";
import { useAppContext } from "../context/AppContext";
import { assets, getAssetUrl } from "../assets/assets";
import toast from "react-hot-toast";

const MyOrder = () => {
  const [myOrders, setMyOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const {
    currency = "₹",
    navigate,
    backendUrl,
    token,
    cancelOrderItemAction,
    products = [],
  } = useAppContext();

  const fetchMyOrders = useCallback(async () => {
    if (!token) {
      setMyOrders([]);
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(`${backendUrl}/api/order/user-orders`, {
        headers: { token },
      });
      const data = await response.json();
      if (data.success && Array.isArray(data.orders)) {
        setMyOrders(data.orders);
      } else {
        setMyOrders([]);
      }
    } catch (error) {
      console.warn("Error fetching user orders:", error.message);
      setMyOrders([]);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, token]);

  useEffect(() => {
    fetchMyOrders();
  }, [fetchMyOrders]);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm("Are you sure you want to cancel this entire order?")) return;
    try {
      const response = await fetch(`${backendUrl}/api/order/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token,
        },
        body: JSON.stringify({ orderId }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success("Order cancelled successfully");
        fetchMyOrders();
      } else {
        toast.error(data.message || "Failed to cancel order");
      }
    } catch {
      toast.error("Error cancelling order");
    }
  };

  const handleCancelItem = async (orderId, item, itemIndex) => {
    const prodName = item.name || item.product?.name || "this product";
    if (!window.confirm(`Are you sure you want to cancel "${prodName}" from this order?`)) return;

    const productId = item.product?._id || item.product || item._id;
    const success = await cancelOrderItemAction(orderId, productId, itemIndex);
    if (success) {
      fetchMyOrders();
    }
  };

  const getStatusBadge = (status = "Pending") => {
    switch (status.toLowerCase()) {
      case "delivered":
        return "bg-emerald-100 text-emerald-800 border border-emerald-200";
      case "cancelled":
        return "bg-rose-100 text-rose-800 border border-rose-200 font-bold";
      case "confirmed":
      case "preparing":
      case "out for delivery":
        return "bg-blue-100 text-blue-800 border border-blue-200";
      default:
        return "bg-amber-100 text-amber-800 border border-amber-200";
    }
  };

  const activeOrders = myOrders.filter(
    (o) => o.status?.toLowerCase() !== "cancelled"
  );
  const cancelledOrders = myOrders.filter(
    (o) => o.status?.toLowerCase() === "cancelled"
  );

  const displayedOrders =
    activeTab === "active"
      ? activeOrders
      : activeTab === "cancelled"
      ? cancelledOrders
      : myOrders;

  if (loading) {
    return (
      <div className="py-20 text-center text-gray-400 font-medium">
        Loading your orders...
      </div>
    );
  }

  if (myOrders.length === 0) {
    return (
      <div className="py-20 text-center max-w-md mx-auto">
        <h2 className="text-xl font-bold text-gray-800 mb-2">No Orders Found</h2>
        <p className="text-gray-500 text-sm mb-6">You haven't placed any orders yet.</p>
        <button
          onClick={() => navigate && navigate("/products")}
          className="px-6 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary-dull transition cursor-pointer shadow-sm"
        >
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="py-8 max-w-4xl mx-auto space-y-6">
      {/* Title Header */}
      <div className="border-b pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Orders</h1>
          <p className="text-xs text-gray-500 mt-1">Track and manage your ordered items</p>
        </div>

        {/* Tab Filters: All, Active, Cancelled */}
        <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl border border-gray-200 text-xs font-medium">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              activeTab === "all"
                ? "bg-white text-gray-800 font-semibold shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            All ({myOrders.length})
          </button>
          <button
            onClick={() => setActiveTab("active")}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              activeTab === "active"
                ? "bg-white text-primary font-semibold shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Active ({activeOrders.length})
          </button>
          <button
            onClick={() => setActiveTab("cancelled")}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              activeTab === "cancelled"
                ? "bg-white text-red-600 font-semibold shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Cancelled ({cancelledOrders.length})
          </button>
        </div>
      </div>

      {/* Empty Filter State */}
      {displayedOrders.length === 0 ? (
        <div className="py-16 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
          <p className="text-gray-600 font-medium">
            No {activeTab} orders found.
          </p>
        </div>
      ) : (
        /* Orders List */
        <div className="space-y-5">
          {displayedOrders.map((order) => {
            const isCancelled = order.status?.toLowerCase() === "cancelled";
            const canCancel =
              !isCancelled &&
              ["pending", "order placed", "confirmed", "preparing"].includes(
                order.status?.toLowerCase()
              );

            return (
              <div
                key={order._id}
                className={`p-5 rounded-2xl border transition-all ${
                  isCancelled
                    ? "bg-gradient-to-br from-red-50/40 via-white to-gray-50/40 border-red-200/80 shadow-2xs"
                    : "bg-white border-gray-200 shadow-xs"
                } space-y-4`}
              >
                {/* Cancelled Alert Banner for Cancelled Orders */}
                {isCancelled && (
                  <div className="flex items-center justify-between px-3.5 py-2 bg-red-50 text-red-700 rounded-xl text-xs border border-red-200/70 font-medium">
                    <span className="flex items-center gap-2 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                      Order Cancelled
                    </span>
                    <span className="text-[11px] text-red-600 bg-white px-2.5 py-0.5 rounded-full border border-red-200">
                      Product Stock Restored
                    </span>
                  </div>
                )}

                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 text-xs">
                  <div>
                    <span className="text-gray-400">Order ID: </span>
                    <span className="font-mono font-bold text-gray-700">
                      #{order._id}
                    </span>
                    <span className="text-gray-400 ml-3">
                      Date:{" "}
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString("en-IN")
                        : "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full font-semibold text-xs ${getStatusBadge(
                        order.status
                      )}`}
                    >
                      {order.status || "Pending"}
                    </span>
                  </div>
                </div>

                {/* Items List */}
                <div className="space-y-3">
                  {order.items?.map((item, idx) => {
                    const name =
                      item.name || item.product?.name || "Fresh Mart Item";
                    const price =
                      item.price ??
                      item.product?.offerPrice ??
                      item.product?.price ??
                      0;
                    const qty = item.quantity || 1;
                    const matchedProduct = products.find(
                      (p) =>
                        p._id === (item.product?._id || item.product) ||
                        (p.name &&
                          item.name &&
                          p.name.trim().toLowerCase() ===
                            item.name.trim().toLowerCase())
                    );
                    const rawImg =
                      item.image ||
                      item.product?.image ||
                      matchedProduct?.image;
                    const imgUrl = getAssetUrl(rawImg) || assets.box_icon;

                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-sm py-1.5 border-b border-gray-100 last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={imgUrl}
                            alt={name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = assets.box_icon;
                            }}
                            className={`w-14 h-14 object-contain p-1 rounded-lg bg-gray-50 border flex-shrink-0 ${
                              isCancelled
                                ? "border-red-100 opacity-60 grayscale-[30%]"
                                : "border-gray-200"
                            }`}
                          />
                          <div>
                            <p
                              className={`font-medium ${
                                isCancelled
                                  ? "text-gray-400 line-through"
                                  : "text-gray-800"
                              }`}
                            >
                              {name}
                            </p>
                            <p className="text-xs text-gray-500">
                              Qty: {qty} × {currency}
                              {price}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-semibold ${
                              isCancelled
                                ? "text-gray-400 line-through"
                                : "text-gray-800"
                            }`}
                          >
                            {currency}
                            {(price * qty).toFixed(2)}
                          </span>
                          {canCancel && (
                            <button
                              onClick={() =>
                                handleCancelItem(order._id, item, idx)
                              }
                              className="px-2.5 py-1 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-200 text-xs font-semibold rounded-lg transition-all cursor-pointer shadow-2xs"
                              title="Cancel this item"
                            >
                              Cancel Item
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Footer / Total */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-sm">
                  <div>
                    <span className="text-xs text-gray-400">Payment: </span>
                    <span className="text-xs font-semibold text-gray-700">
                      {order.paymentMethod || "COD"} (
                      {order.paymentStatus || "Unpaid"})
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div>
                      <span className="text-xs text-gray-400 mr-2">
                        Total Amount:
                      </span>
                      <span
                        className={`text-base font-extrabold ${
                          isCancelled ? "text-gray-400 line-through" : "text-primary"
                        }`}
                      >
                        {currency}
                        {order.totalAmount || order.amount || 0}
                      </span>
                    </div>
                    {canCancel && (
                      <button
                        onClick={() => handleCancelOrder(order._id)}
                        className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border border-rose-200 text-xs font-semibold rounded-lg transition-all cursor-pointer shadow-2xs"
                      >
                        Cancel Entire Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyOrder;