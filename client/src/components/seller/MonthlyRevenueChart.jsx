import React, { useState } from 'react';

const MonthlyRevenueChart = ({ data = [], loading = false, error = null, onRetry }) => {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col justify-between">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="space-y-1">
            <div className="h-5 w-40 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-3 w-56 bg-gray-100 rounded animate-pulse"></div>
          </div>
          <div className="h-6 w-24 bg-gray-100 rounded-full animate-pulse"></div>
        </div>
        <div className="h-64 flex items-end justify-between gap-3 pt-10 pb-4 px-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <div
                className="w-full max-w-[48px] bg-gray-100 rounded-t-xl animate-pulse"
                style={{ height: `${30 + (i * 12) % 60}%` }}
              ></div>
              <div className="h-3 w-10 bg-gray-200 rounded animate-pulse"></div>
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
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <p className="text-sm font-semibold text-gray-800">Failed to load revenue chart</p>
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

  const hasData = Array.isArray(data) && data.length > 0;
  const totalTimelineRevenue = hasData
    ? data.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0)
    : 0;
  const maxRevenue = hasData
    ? Math.max(...data.map((item) => Number(item.revenue) || 0), 100)
    : 100;
  const currentMonthItem = hasData ? data.find((item) => item.isCurrentMonth) || data[data.length - 1] : null;

  // Format currency helpers
  const formatCompact = (val) => {
    if (!val || val === 0) return '₹0';
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
    return `₹${val}`;
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col justify-between relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-gray-800">Monthly Revenue</h2>
            <span className="text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
              Column Chart
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Timeline of verified sales revenue & order counts (excluding cancelled orders)
          </p>
        </div>
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60 font-mono">
            Total: ₹{totalTimelineRevenue.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Chart Canvas Area */}
      {!hasData || totalTimelineRevenue === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 text-center text-gray-400">
          <div className="w-12 h-12 rounded-full bg-gray-50 text-gray-300 flex items-center justify-center mb-3 border border-gray-200/60">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <p className="text-sm font-semibold text-gray-700">No Sales Records Available</p>
          <p className="text-xs text-gray-400 mt-1 max-w-xs">
            Monthly revenue will dynamically graph here once customer orders are placed and confirmed.
          </p>
        </div>
      ) : (
        <div className="relative my-4">
          {/* Subtle horizontal grid lines */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-8 pt-6 opacity-30">
            <div className="border-b border-dashed border-gray-300 w-full flex justify-end">
              <span className="text-[10px] text-gray-400 -mt-3 mr-1">{formatCompact(maxRevenue)}</span>
            </div>
            <div className="border-b border-dashed border-gray-300 w-full flex justify-end">
              <span className="text-[10px] text-gray-400 -mt-3 mr-1">{formatCompact(maxRevenue * 0.5)}</span>
            </div>
            <div className="border-b border-gray-200 w-full flex justify-end">
              <span className="text-[10px] text-gray-400 -mt-3 mr-1">₹0</span>
            </div>
          </div>

          {/* Bar Columns Container */}
          <div className="h-64 sm:h-72 flex items-end justify-between gap-2 sm:gap-4 pt-10 pb-2 px-2 relative z-10">
            {data.map((item, index) => {
              const revenue = Number(item.revenue) || 0;
              const heightPercent = maxRevenue > 0 ? (revenue / maxRevenue) * 100 : 0;
              // Minimum visible bar height if revenue > 0
              const visualHeight = revenue > 0 ? Math.max(heightPercent, 8) : 4;
              const isHovered = hoveredIndex === index;
              const isCurrent = Boolean(item.isCurrentMonth);

              return (
                <div
                  key={item.monthKey || index}
                  className="flex-1 flex flex-col items-center h-full justify-end group relative cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  {/* Hover Tooltip / Floating Card */}
                  {isHovered && (
                    <div className="absolute -top-16 left-1/2 -translate-x-1/2 z-30 bg-gray-900 text-white px-3 py-2 rounded-xl text-center shadow-xl pointer-events-none whitespace-nowrap animate-fadeIn border border-gray-700">
                      <p className="text-[11px] font-bold text-gray-200 flex items-center justify-center gap-1">
                        {item.fullLabel || item.shortLabel}
                        {isCurrent && (
                          <span className="text-[9px] bg-primary text-white px-1.5 py-0.2 rounded-full font-semibold">
                            Current
                          </span>
                        )}
                      </p>
                      <p className="text-xs font-black text-emerald-400 font-mono mt-0.5">
                        ₹{revenue.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {item.ordersCount || 0} {(item.ordersCount === 1) ? 'order' : 'orders'} placed
                      </p>
                    </div>
                  )}

                  {/* Revenue Value Badge above bar */}
                  <div
                    className={`text-[10px] sm:text-[11px] font-mono font-bold transition-all duration-200 mb-1.5 ${
                      isCurrent
                        ? 'text-primary'
                        : isHovered
                        ? 'text-gray-900 scale-105'
                        : revenue > 0
                        ? 'text-gray-600'
                        : 'text-gray-300'
                    }`}
                  >
                    {formatCompact(revenue)}
                  </div>

                  {/* Vertical Bar */}
                  <div className="w-full flex justify-center items-end h-[70%]">
                    <div
                      className={`w-full max-w-[42px] rounded-t-xl transition-all duration-500 ease-out relative ${
                        isCurrent
                          ? 'bg-gradient-to-t from-primary to-orange-400 shadow-md ring-2 ring-primary/30'
                          : revenue > 0
                          ? 'bg-gradient-to-t from-teal-500 to-emerald-400 hover:from-teal-600 hover:to-emerald-500 shadow-xs'
                          : 'bg-gray-200/80'
                      } ${isHovered ? 'scale-x-105 brightness-105' : ''}`}
                      style={{ height: `${visualHeight}%` }}
                    >
                      {/* Top highlight cap */}
                      {revenue > 0 && (
                        <div className="w-full h-1.5 bg-white/30 rounded-t-xl absolute top-0 left-0"></div>
                      )}
                    </div>
                  </div>

                  {/* X-Axis Month Label */}
                  <div className="mt-2.5 flex flex-col items-center">
                    <span
                      className={`text-[11px] sm:text-xs font-semibold tracking-tight transition-colors ${
                        isCurrent
                          ? 'text-primary font-bold'
                          : isHovered
                          ? 'text-gray-900 font-bold'
                          : 'text-gray-600'
                      }`}
                    >
                      {item.monthName || item.shortLabel?.split(' ')[0] || item.shortLabel}
                    </span>
                    {isCurrent ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-0.5" title="Current Month"></span>
                    ) : (
                      <span className="text-[9px] text-gray-400">
                        '{String(item.monthKey || '').slice(2, 4)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Legend */}
      <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-gradient-to-r from-primary to-orange-400 inline-block shadow-2xs"></span>
            <span className="font-medium text-gray-700">
              Current Month: {currentMonthItem ? `₹${(currentMonthItem.revenue || 0).toLocaleString()}` : '₹0'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-gradient-to-r from-teal-500 to-emerald-400 inline-block"></span>
            <span>Past Months</span>
          </div>
        </div>
        <span className="text-emerald-600 font-semibold">Dynamic MongoDB Aggregation</span>
      </div>
    </div>
  );
};

export default MonthlyRevenueChart;
