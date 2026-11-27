import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';
import TopSellingBarChart from '../../components/seller/TopSellingBarChart';
import MonthlyRevenueChart from '../../components/seller/MonthlyRevenueChart';
import AdminChangePasswordModal from '../../components/seller/AdminChangePasswordModal';

const Dashboard = () => {
  const { backendUrl, sellerToken, sellerInfo } = useAppContext();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalSales: 0,
    monthlyRevenue: 0,
    monthlyOrdersCount: 0,
    selectedMonth: '',
    availableMonths: [],
    topSellingItems: [],
    recentOrders: [],
    pendingOrders: 0,
    completedOrders: 0,
    lowStockProducts: 0,
  });
  const [selectedMonth, setSelectedMonth] = useState('');
  const [loading, setLoading] = useState(true);

  // Dedicated state for ONLY TWO Charts: Top Selling Products & Monthly Revenue
  const [chartData, setChartData] = useState({
    topSellingItems: [],
    monthlyRevenueData: [],
  });
  const [chartsLoading, setChartsLoading] = useState(true);
  const [chartsError, setChartsError] = useState(null);

  // Mandatory / Voluntary Admin Password Change Modal state
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isMandatoryChange, setIsMandatoryChange] = useState(false);

  // Check if initial admin password change is required
  useEffect(() => {
    if (sellerInfo?.mustChangePassword) {
      setIsMandatoryChange(true);
      setIsPasswordModalOpen(true);
    }
  }, [sellerInfo]);

  // Fetch KPI Stats
  const fetchDashboardStats = useCallback(async (monthParam) => {
    try {
      setLoading(true);
      const queryMonth = monthParam || selectedMonth;
      const url = queryMonth
        ? `${backendUrl}/api/seller/dashboard-stats?month=${queryMonth}`
        : `${backendUrl}/api/seller/dashboard-stats`;

      const res = await fetch(url, {
        headers: { token: sellerToken },
      });
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        if (!selectedMonth && data.stats.selectedMonth) {
          setSelectedMonth(data.stats.selectedMonth);
        }
      } else {
        toast.error(data.message || 'Failed to fetch dashboard stats');
      }
    } catch (err) {
      toast.error(err.message || 'Error loading dashboard stats');
    } finally {
      setLoading(false);
    }
  }, [backendUrl, sellerToken, selectedMonth]);

  // Fetch Charts Data from GET /api/admin/sales-charts
  const fetchSalesCharts = useCallback(async () => {
    if (!sellerToken) return;
    try {
      setChartsLoading(true);
      setChartsError(null);
      const res = await fetch(`${backendUrl}/api/admin/sales-charts`, {
        headers: { token: sellerToken },
      });
      const data = await res.json();
      if (data.success) {
        setChartData({
          topSellingItems: data.topSellingItems || [],
          monthlyRevenueData: data.monthlyRevenueData || [],
        });
      } else {
        setChartsError(data.message || 'Failed to load sales charts data');
      }
    } catch (err) {
      setChartsError(err.message || 'Network error loading sales charts');
    } finally {
      setChartsLoading(false);
    }
  }, [backendUrl, sellerToken]);

  useEffect(() => {
    if (sellerToken) {
      fetchDashboardStats();
      fetchSalesCharts();
    }
  }, [sellerToken, fetchDashboardStats, fetchSalesCharts]);

  const handleRefreshAll = () => {
    fetchDashboardStats(selectedMonth);
    fetchSalesCharts();
    toast.success('Dashboard metrics refreshed');
  };

  const handleMonthChange = (e) => {
    const newMonth = e.target.value;
    setSelectedMonth(newMonth);
    fetchDashboardStats(newMonth);
  };

  // Helper to format "YYYY-MM" to "Month Year" (e.g. "November 2026")
  const formatMonthLabel = (monthStr) => {
    if (!monthStr || !monthStr.includes('-')) return monthStr;
    const [year, month] = monthStr.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
            <span className="text-[11px] font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              Fresh Mart
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">Live store overview & accurate database sales analytics</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => {
              setIsMandatoryChange(false);
              setIsPasswordModalOpen(true);
            }}
            className="px-3.5 py-2 border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
            title="Update Admin Password"
          >
            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
            <span>Password</span>
          </button>
          <button
            onClick={handleRefreshAll}
            className="px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Refresh Data
          </button>
          <Link
            to="/admin/add-product"
            className="px-4 py-2 bg-primary text-white hover:bg-primary-dull rounded-xl text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            + Add Product
          </Link>
        </div>
      </div>

      {/* Mandatory / Voluntary Password Change Modal */}
      <AdminChangePasswordModal
        isOpen={isPasswordModalOpen}
        isMandatory={isMandatoryChange}
        onClose={() => {
          if (!isMandatoryChange) setIsPasswordModalOpen(false);
        }}
        onPasswordChanged={() => {
          setIsMandatoryChange(false);
          setIsPasswordModalOpen(false);
        }}
      />

      {loading && !stats.totalSales ? (
        <div className="py-16 text-center text-gray-400 font-medium">Loading real-time database metrics...</div>
      ) : (
        <>
          {/* Main KPI Summary Cards on Top */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* 1. Total Lifetime Sales */}
            <div className="p-6 bg-gradient-to-br from-emerald-50 to-white rounded-2xl border border-emerald-100 shadow-sm flex flex-col justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Total Lifetime Sales</span>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-gray-900">₹{(stats.totalSales || 0).toLocaleString()}</span>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">INR</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">Verified from actual customer orders</p>
            </div>

            {/* 2. Monthly Revenue */}
            <div className="p-6 bg-gradient-to-br from-amber-50 to-white rounded-2xl border border-amber-100 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Monthly Revenue</span>
                {stats.availableMonths && stats.availableMonths.length > 0 && (
                  <select
                    id="monthSelect"
                    value={selectedMonth}
                    onChange={handleMonthChange}
                    className="text-[11px] font-semibold text-gray-700 bg-white border border-gray-200 rounded-md px-1.5 py-0.5 outline-none focus:border-primary cursor-pointer shadow-2xs"
                  >
                    {stats.availableMonths.map((m) => (
                      <option key={m} value={m}>
                        {formatMonthLabel(m)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-gray-900">₹{(stats.monthlyRevenue || 0).toLocaleString()}</span>
                <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
                  {stats.monthlyOrdersCount || 0} Orders
                </span>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">
                Revenue for {formatMonthLabel(selectedMonth || stats.selectedMonth)}
              </p>
            </div>

            {/* 3. Total Orders */}
            <div className="p-6 bg-gradient-to-br from-blue-50 to-white rounded-2xl border border-blue-100 shadow-sm flex flex-col justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Total Orders</span>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-gray-900">{stats.totalOrders || 0}</span>
                <Link to="/admin/orders" className="text-xs font-semibold text-blue-700 bg-blue-100 px-2.5 py-1 rounded-full hover:underline">
                  Manage &rarr;
                </Link>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-2">
                <span className="text-blue-600 font-medium">{stats.completedOrders || 0} Delivered</span>
                <span>•</span>
                <span className="text-amber-600 font-medium">{stats.pendingOrders || 0} Active</span>
              </div>
            </div>

            {/* 4. Total Products */}
            <div className="p-6 bg-gradient-to-br from-cyan-50 to-white rounded-2xl border border-cyan-100 shadow-sm flex flex-col justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-600">Total Products</span>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-gray-900">{stats.totalProducts || 0}</span>
                <Link to="/admin/products" className="text-xs font-semibold text-cyan-700 bg-cyan-100 px-2.5 py-1 rounded-full hover:underline">
                  Inventory &rarr;
                </Link>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">
                {stats.lowStockProducts > 0 ? (
                  <span className="text-amber-600 font-medium">{stats.lowStockProducts} Low / Out of stock</span>
                ) : (
                  <span className="text-green-600 font-medium">All stocks optimal</span>
                )}
              </p>
            </div>
          </div>

          {/* TWO CHARTS SECTION: Side-by-side on desktop (lg:grid-cols-2), stacked vertically on mobile */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Top Selling Products (Horizontal Bar Chart) */}
            <TopSellingBarChart
              data={chartData.topSellingItems}
              loading={chartsLoading}
              error={chartsError}
              onRetry={fetchSalesCharts}
            />

            {/* Chart 2: Monthly Revenue (Vertical Column / Bar Chart) */}
            <MonthlyRevenueChart
              data={chartData.monthlyRevenueData}
              loading={chartsLoading}
              error={chartsError}
              onRetry={fetchSalesCharts}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
