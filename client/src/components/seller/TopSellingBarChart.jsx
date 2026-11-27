import React, { useState } from 'react';

const TopSellingBarChart = ({ data = [], loading = false, error = null, onRetry }) => {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  // Gradient colors for the horizontal bars
  const barColors = [
    'from-emerald-500 to-teal-400',
    'from-orange-500 to-amber-400',
    'from-blue-500 to-cyan-400',
    'from-purple-500 to-indigo-400',
    'from-rose-500 to-pink-400',
    'from-amber-500 to-yellow-400',
    'from-cyan-500 to-sky-400',
    'from-violet-500 to-fuchsia-400',
    'from-teal-500 to-emerald-400',
    'from-indigo-500 to-blue-400',
  ];

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col justify-between">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="space-y-1">
            <div className="h-5 w-40 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-3 w-56 bg-gray-100 rounded animate-pulse"></div>
          </div>
          <div className="h-6 w-20 bg-gray-100 rounded-full animate-pulse"></div>
        </div>
        <div className="space-y-4 py-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="flex justify-between">
                <div className="h-4 w-28 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-4 w-12 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="h-4 w-full bg-gray-100 rounded-full animate-pulse"></div>
            </div>
          ))}
        </div>
        <div className="h-4 w-48 bg-gray-100 rounded animate-pulse mx-auto"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col items-center justify-center text-center min-h-[360px]">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mb-3">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <p className="text-sm font-semibold text-gray-800">Failed to load chart data</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">{error}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-4 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Retry Loading
          </button>
        )}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col justify-between min-h-[360px]">
        <div className="pb-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">Top Selling Products</h2>
          <p className="text-xs text-gray-500 mt-0.5">Horizontal bar chart of best-selling food products by quantity</p>
        </div>
        <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
          <div className="w-12 h-12 rounded-full bg-gray-50 text-gray-300 flex items-center justify-center mb-3 border border-gray-200/60">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-gray-700">No Sales Records Available</p>
          <p className="text-xs text-gray-400 mt-1 max-w-xs">
            As soon as eligible customer orders are confirmed, the top-selling items will dynamically display here.
          </p>
        </div>
        <div className="pt-3 border-t border-gray-50 text-[11px] text-gray-400 text-center">
          Real-time MongoDB Order Item Aggregation
        </div>
      </div>
    );
  }

  // Find max quantity for relative bar width calculation
  const maxQuantity = Math.max(...data.map((item) => item.quantity || 0), 1);
  const totalQuantity = data.reduce((sum, item) => sum + (item.quantity || 0), 0);

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col justify-between relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-gray-800">Top Selling Products</h2>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
              Bar Chart
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Ranked by total quantities sold (highest to lowest, excluding cancelled orders)
          </p>
        </div>
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <span className="text-xs font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
            Top {data.length} Products
          </span>
        </div>
      </div>

      {/* Chart Body: Horizontal Bars */}
      <div className="space-y-3.5 my-4">
        {data.map((item, index) => {
          const percentageOfMax = Math.round(((item.quantity || 0) / maxQuantity) * 100);
          const shareOfTotal = totalQuantity > 0 ? ((item.quantity / totalQuantity) * 100).toFixed(1) : 0;
          const isHovered = hoveredIndex === index;
          const barColor = barColors[index % barColors.length];

          return (
            <div
              key={index}
              className={`p-2.5 rounded-xl transition-all duration-200 cursor-pointer ${
                isHovered ? 'bg-gray-50/90 shadow-2xs' : 'hover:bg-gray-50/50'
              }`}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              title={`${item.name}: ${item.quantity} units sold (₹${(item.revenue || 0).toLocaleString()})`}
            >
              {/* Product Label & Quantities */}
              <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-black shrink-0 ${
                      index === 0
                        ? 'bg-amber-400 text-white shadow-xs'
                        : index === 1
                        ? 'bg-slate-300 text-slate-700 shadow-xs'
                        : index === 2
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {item.rank || index + 1}
                  </span>
                  <span className="font-semibold text-gray-800 truncate" title={item.name}>
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold text-gray-900 font-mono">
                    {item.quantity} <span className="text-[11px] font-normal text-gray-500">sold</span>
                  </span>
                  <span className="text-gray-400 text-[11px] hidden sm:inline font-mono">
                    ₹{(item.revenue || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Horizontal Bar */}
              <div className="relative w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-500 ease-out`}
                  style={{ width: `${Math.max(percentageOfMax, 5)}%` }}
                ></div>
              </div>

              {/* Tooltip detail on hover */}
              {isHovered && (
                <div className="flex items-center justify-between mt-1 text-[11px] text-gray-500 px-1 pt-0.5 animate-fadeIn">
                  <span>Relative share: {shareOfTotal}% of listed sales</span>
                  <span className="font-medium text-emerald-600">Revenue: ₹{(item.revenue || 0).toLocaleString()}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Legend / Summary */}
      <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
        <span>Total Units Mapped: <strong className="text-gray-800">{totalQuantity}</strong></span>
        <span className="text-primary font-medium">Sorted: Highest to Lowest</span>
      </div>
    </div>
  );
};

export default TopSellingBarChart;
