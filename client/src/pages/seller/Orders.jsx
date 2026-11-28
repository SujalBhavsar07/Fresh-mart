import React, { useEffect, useState, useCallback } from 'react';
import { useAppContext } from '../../context/AppContext';
import { assets, getAssetUrl } from '../../assets/assets';
import toast from 'react-hot-toast';

const Orders = () => {
  const { currency, backendUrl, sellerToken, token } = useAppContext();

  // Seller orders data state
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchSellerOrders = useCallback(async () => {
    if (!sellerToken) {
      setOrders([]);
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(`${backendUrl}/api/order/seller-orders`, {
        headers: { token: sellerToken },
      });
      const data = await response.json();
      if (data.success && Array.isArray(data.orders)) {
        setOrders(data.orders);
      } else {
        setOrders([]);
      }
    } catch (e) {
      console.warn('Error fetching seller orders:', e.message);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, sellerToken]);

  useEffect(() => {
    fetchSellerOrders();
  }, [fetchSellerOrders]);

  // Update Order Fulfillment Status
  const handleStatusChange = async (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order._id === orderId ? { ...order, status: newStatus } : order
      )
    );
    toast.success(`Order status updated to "${newStatus}"`);

    const activeToken = sellerToken || token;
    if (activeToken) {
      try {
        await fetch(`${backendUrl}/api/order/update-status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', token: activeToken },
          body: JSON.stringify({ orderId, status: newStatus }),
        });
      } catch (e) {
        console.warn('Failed to update status on server:', e.message);
      }
    }
  };

  // Update Payment Status (Pending / Paid) or Payment Method
  const handlePaymentChange = async (orderId, newPaymentStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order._id === orderId
          ? { ...order, paymentStatus: newPaymentStatus, payment: newPaymentStatus === 'Paid' }
          : order
      )
    );
    toast.success(`Payment status set to "${newPaymentStatus}"`);

    const activeToken = sellerToken || token;
    if (activeToken) {
      try {
        await fetch(`${backendUrl}/api/order/update-payment`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', token: activeToken },
          body: JSON.stringify({ orderId, paymentStatus: newPaymentStatus }),
        });
      } catch (e) {
        console.warn('Failed to update payment status on server:', e.message);
      }
    }
  };

  // Delete Order (Seller / Admin)
  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm(`Are you sure you want to delete order ${orderId}? This cannot be undone.`)) {
      return;
    }

    // Optimistically remove from state
    setOrders((prev) => prev.filter((order) => order._id !== orderId));
    toast.success('Order deleted successfully');

    const activeToken = sellerToken || token;
    if (activeToken) {
      try {
        const response = await fetch(`${backendUrl}/api/order/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', token: activeToken },
          body: JSON.stringify({ orderId }),
        });
        const data = await response.json();
        if (!data.success) {
          toast.error(data.message || 'Failed to delete order on server');
          fetchSellerOrders();
        }
      } catch (e) {
        console.warn('Failed to delete order on server:', e.message);
        fetchSellerOrders();
      }
    }
  };

  const filteredOrders = orders.filter((order) => {
    const q = searchTerm.toLowerCase().trim();
    const addressObj = typeof order.address === 'object' ? order.address : { street: order.address };
    const customerName = order.userName || addressObj.fullName || (addressObj.firstName ? `${addressObj.firstName} ${addressObj.lastName || ''}`.trim() : '');
    const phone = order.phone || addressObj.phone || '';
    const itemsText = (order.items || []).map((i) => i.name || i.product?.name || '').join(' ');

    const matchesSearch =
      !q ||
      order._id?.toLowerCase().includes(q) ||
      customerName.toLowerCase().includes(q) ||
      phone.includes(q) ||
      itemsText.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === 'All' ||
      order.status?.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex-1 py-10 text-center text-gray-500">
        Loading seller orders...
      </div>
    );
  }

  return (
    <div className="flex-1 py-10 flex flex-col justify-between">
      <div className="w-full md:p-10 p-4">
        {/* Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 gap-3">
          <div>
            <h2 className="text-lg font-medium text-gray-800">Orders Management</h2>
            <p className="text-xs text-gray-500">Manage customer grocery orders and statuses</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 border border-gray-300 rounded text-sm outline-none focus:border-primary bg-white cursor-pointer"
            >
              <option value="All">All Statuses ({orders.length})</option>
              <option value="Order Placed">Order Placed</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Preparing">Preparing</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search by ID, name, phone, item..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-3 pr-7 py-1.5 border border-gray-300 rounded text-sm outline-none focus:border-primary w-full sm:w-64"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 border border-dashed border-gray-300 rounded-lg bg-gray-50 text-gray-500">
            <p className="text-base font-medium">No orders found</p>
            <p className="text-xs mt-1">New customer orders will appear here.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[950px]">
                <thead>
                  <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Customer & Contact</th>
                    <th className="px-4 py-3">Ordered Food</th>
                    <th className="px-4 py-3">Order Total</th>
                    <th className="px-4 py-3 text-center">Payment</th>
                    <th className="px-4 py-3 text-center">Payment Status</th>
                    <th className="px-4 py-3 text-center">Order Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                  {filteredOrders.length > 0 ? (
                    filteredOrders.map((order) => {
                    const addressObj = typeof order.address === 'object' ? order.address : { street: order.address };
                    const customerName = order.userName || addressObj.fullName || (addressObj.firstName ? `${addressObj.firstName} ${addressObj.lastName || ''}`.trim() : 'Customer');
                    const customerPhone = order.phone || addressObj.phone || 'N/A';
                    const customerEmail = order.userEmail || addressObj.email || 'N/A';
                    const currentPaymentStatus = order.paymentStatus || 'Unpaid';
                    const formattedAddress = addressObj.street
                      ? `${addressObj.street}${addressObj.city ? `, ${addressObj.city}` : ''}${addressObj.state ? `, ${addressObj.state}` : ''}${addressObj.zipcode ? ` - ${addressObj.zipcode}` : ''}`
                      : (order.address || 'N/A');

                    return (
                      <tr key={order._id} className="hover:bg-gray-50/50">
                        {/* Order ID */}
                        <td className="px-4 py-4 font-mono text-xs font-medium text-gray-600 align-top">
                          {order._id}
                        </td>

                        {/* Customer & Contact */}
                        <td className="px-4 py-4 align-top">
                          <p className="font-semibold text-gray-800">{customerName}</p>
                          <p className="text-xs text-gray-500 font-mono">{customerPhone}</p>
                          {customerEmail !== 'N/A' && (
                            <p className="text-xs text-gray-400">{customerEmail}</p>
                          )}
                          <p className="text-[11px] text-gray-600 mt-1 max-w-xs leading-relaxed">
                            {formattedAddress}
                          </p>
                        </td>

                        {/* Ordered Food */}
                        <td className="px-4 py-4 align-top space-y-2">
                          {order.items?.map((item, idx) => {
                            const rawImg = item.image || item.product?.image;
                            const imgUrl = getAssetUrl(rawImg) || assets.box_icon;
                            return (
                              <div key={idx} className="flex items-center gap-2 text-xs text-gray-700">
                                <img
                                  src={imgUrl}
                                  alt={item.name || 'Product'}
                                  className="w-8 h-8 object-contain rounded border border-gray-200 bg-gray-50 p-0.5 flex-shrink-0"
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = assets.box_icon;
                                  }}
                                />
                                <div>
                                  <span className="font-medium text-gray-900">{item.name || item.product?.name || 'Item'}</span>
                                  <span className="text-gray-500 ml-1">× {item.quantity}</span>
                                  <span className="text-gray-400 ml-1 font-mono">(@ {currency}{item.price || 0})</span>
                                </div>
                              </div>
                            );
                          })}
                        </td>

                        {/* Order Total */}
                        <td className="px-4 py-4 font-bold text-gray-900 align-top whitespace-nowrap">
                          {currency}{order.amount || order.totalAmount || 0}
                        </td>

                        {/* Payment Method */}
                        <td className="px-4 py-4 text-center align-top whitespace-nowrap">
                          <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded-md bg-gray-100 text-gray-700 border border-gray-200">
                            {order.paymentMethod || 'COD'}
                          </span>
                        </td>

                        {/* Payment Status Dropdown */}
                        <td className="px-4 py-4 text-center align-top whitespace-nowrap">
                          <select
                            value={currentPaymentStatus}
                            onChange={(e) => handlePaymentChange(order._id, e.target.value)}
                            className={`px-2.5 py-1.5 font-semibold border rounded-md outline-none cursor-pointer text-xs ${currentPaymentStatus === 'Paid'
                                ? 'bg-green-50 border-green-300 text-green-700'
                                : 'bg-amber-50 border-amber-300 text-amber-700'
                              }`}
                          >
                            <option value="Unpaid">Unpaid</option>
                            <option value="Paid">Paid</option>
                          </select>
                        </td>

                        {/* Order Status Dropdown */}
                        <td className="px-4 py-4 text-center align-top whitespace-nowrap">
                          <select
                            value={order.status || 'Pending'}
                            onChange={(e) => handleStatusChange(order._id, e.target.value)}
                            className="px-2.5 py-1.5 font-medium border border-gray-300 rounded-md bg-white text-gray-700 outline-none focus:border-primary cursor-pointer text-xs"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Order Placed">Order Placed</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Preparing">Preparing</option>
                            <option value="Out for Delivery">Out for Delivery</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-4 text-right align-top whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleStatusChange(order._id, order.status || 'Confirmed')}
                              className="px-2.5 py-1 bg-primary/10 text-primary hover:bg-primary/20 rounded text-xs font-medium cursor-pointer transition"
                            >
                              Update
                            </button>
                            <button
                              onClick={() => handleDeleteOrder(order._id)}
                              title="Delete Order"
                              className="px-2.5 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded text-xs font-medium cursor-pointer transition border border-red-200"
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
                    <td colSpan="8" className="text-center py-8 text-gray-400 text-sm">
                      No orders found matching "{searchTerm}".
                    </td>
                  </tr>
                )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;