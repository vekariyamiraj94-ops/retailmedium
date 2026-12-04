import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Package,
  Grid,
  Boxes,
  AlertTriangle,
  XCircle,
  Percent,
  Bell,
  Wifi,
  PlusCircle,
  Pencil,
  Trash2,
  FolderEdit,
  ArrowUpDown,
  Megaphone,
  Activity,
  ShoppingBag,
  Clock,
  CheckCircle2,
  IndianRupee,
  BarChart3
} from 'lucide-react';
import { AdminOverviewStats, Order, formatINR, ActivityLog } from '@supermarket/shared';
import { AdminOrdersPanel } from './AdminOrdersPanel';

interface AdminOverviewTabProps {
  stats: (AdminOverviewStats & { connectedCustomers: number; connectedBrowsers: number }) | null;
  orders: Order[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
  onNavigateTab: (tab: string) => void;
}

const CHART_PALETTE = [
  '#10B981',
  '#06B6D4',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#F59E0B',
  '#14B8A6',
  '#3B82F6',
  '#F97316',
  '#84CC16',
  '#D946EF',
  '#0EA5E9',
  '#22C55E',
  '#E11D48',
  '#4F46E5',
  '#0D9488',
  '#EA580C',
  '#7C3AED'
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeArcSlice(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
) {
  const clampedEnd = endAngle - startAngle >= 359.99 ? startAngle + 359.99 : endAngle;
  const largeArc = clampedEnd - startAngle > 180 ? 1 : 0;

  const p1 = polarToCartesian(cx, cy, outerR, startAngle);
  const p2 = polarToCartesian(cx, cy, outerR, clampedEnd);

  if (innerR <= 0) {
    return `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y} Z`;
  }

  const p3 = polarToCartesian(cx, cy, innerR, clampedEnd);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    'Z'
  ].join(' ');
}

function mapActivityMeta(act: ActivityLog): {
  label: string;
  badgeClass: string;
  iconBg: string;
  icon: React.ReactNode;
} {
  switch (act.action) {
    case 'ORDER_PLACED':
      return {
        label: 'Order Placed',
        badgeClass: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-transparent',
        iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
        icon: <ShoppingBag className="w-4 h-4" />
      };
    case 'ORDER_CANCELLED':
      return {
        label: 'Order Cancelled',
        badgeClass: 'bg-gradient-to-r from-rose-500 to-pink-500 text-white border-transparent',
        iconBg: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white',
        icon: <XCircle className="w-4 h-4" />
      };
    case 'ORDER_STATUS_UPDATED':
      return {
        label: 'Order Updated',
        badgeClass: 'bg-gradient-to-r from-indigo-500 to-sky-500 text-white border-transparent',
        iconBg: 'bg-gradient-to-br from-indigo-500 to-sky-600 text-white',
        icon: <CheckCircle2 className="w-4 h-4" />
      };
    case 'PRODUCT_CREATED':
      return {
        label: 'Product Added',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        iconBg: 'bg-gradient-to-br from-emerald-400 to-green-600 text-white',
        icon: <PlusCircle className="w-4 h-4" />
      };
    case 'PRODUCT_UPDATED':
      return {
        label: 'Product Updated',
        badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
        iconBg: 'bg-gradient-to-br from-sky-400 to-blue-600 text-white',
        icon: <Pencil className="w-4 h-4" />
      };
    case 'PRODUCT_DELETED':
      return {
        label: 'Product Deleted',
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
        iconBg: 'bg-gradient-to-br from-rose-400 to-red-600 text-white',
        icon: <Trash2 className="w-4 h-4" />
      };
    case 'CATEGORY_UPDATED':
    case 'CATEGORY_CREATED':
    case 'CATEGORY_STATUS':
    case 'CATEGORY_DELETED':
    case 'CATEGORY_MIGRATION':
      return {
        label: 'Category Updated',
        badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
        iconBg: 'bg-gradient-to-br from-teal-400 to-cyan-600 text-white',
        icon: <FolderEdit className="w-4 h-4" />
      };
    case 'INVENTORY_UPDATED':
    case 'PRODUCT_AVAILABILITY':
      return {
        label: 'Stock Changed',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        iconBg: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white',
        icon: <ArrowUpDown className="w-4 h-4" />
      };
    case 'NOTIFICATION_SENT':
    case 'NOTIFICATION_UPDATED':
    case 'NOTIFICATIONS_DELETED':
      return {
        label: 'Notification Published',
        badgeClass: 'bg-violet-100 text-violet-800 border-violet-200',
        iconBg: 'bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white',
        icon: <Megaphone className="w-4 h-4" />
      };
    default:
      return {
        label: act.action.replace(/_/g, ' '),
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        iconBg: 'bg-gradient-to-br from-slate-500 to-slate-700 text-white',
        icon: <Activity className="w-4 h-4" />
      };
  }
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  stats,
  orders,
  onRefresh,
  onNotice,
  onNavigateTab
}) => {
  const [subView, setSubView] = useState<'analytics' | 'orders'>('analytics');
  const [hoveredDoughnutIdx, setHoveredDoughnutIdx] = useState<number | null>(null);
  const [hoveredPieIdx, setHoveredPieIdx] = useState<number | null>(null);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const doughnutSlices = useMemo(() => {
    if (!stats) return [];
    const total = Math.max(1, stats.categoryBreakdown.reduce((s, c) => s + c.count, 0));
    let angle = 0;
    return stats.categoryBreakdown
      .filter((c) => c.count > 0)
      .map((c, idx) => {
        const deg = (c.count / total) * 360;
        const start = angle;
        const end = angle + deg;
        angle = end;
        return {
          ...c,
          pct: Math.round((c.count / total) * 1000) / 10,
          color: CHART_PALETTE[idx % CHART_PALETTE.length],
          start,
          end
        };
      });
  }, [stats]);

  const stockPieSlices = useMemo(() => {
    if (!stats) return [];
    const healthy = Math.max(0, stats.inStockProducts - stats.lowStockProducts);
    const low = Math.max(0, stats.lowStockProducts);
    const out = Math.max(0, stats.outOfStockProducts);
    const raw = [
      { label: 'In Stock (Healthy)', count: healthy, color: '#10B981', pill: 'from-emerald-50 to-teal-50 border-emerald-200' },
      { label: 'Low Stock (<= 10)', count: low, color: '#F59E0B', pill: 'from-amber-50 to-orange-50 border-amber-200' },
      { label: 'Out of Stock', count: out, color: '#F43F5E', pill: 'from-rose-50 to-pink-50 border-rose-200' }
    ].filter((s) => s.count > 0);
    const total = Math.max(1, raw.reduce((s, r) => s + r.count, 0));
    let angle = 0;
    return raw.map((r) => {
      const deg = (r.count / total) * 360;
      const start = angle;
      const end = angle + deg;
      angle = end;
      return {
        ...r,
        pct: Math.round((r.count / total) * 1000) / 10,
        start,
        end
      };
    });
  }, [stats]);

  if (!stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-28 bg-white/80 rounded-2xl border border-emerald-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const maxStock = Math.max(1, ...stats.categoryBreakdown.map((c) => c.stock));
  const maxDailyOrders = Math.max(1, ...(stats.dailyOrders || []).map((d) => d.orders));
  const maxMonthlySales = Math.max(1, ...(stats.monthlySales || []).map((m) => m.sales));
  const maxBestQty = Math.max(1, ...(stats.bestSellingProducts || []).map((b) => b.soldQuantity));
  const maxCatRevenue = Math.max(1, ...(stats.categorySales || []).map((c) => c.revenue));

  const kpiCards = [
    {
      title: 'Total Products',
      value: stats.totalProducts.toLocaleString('en-IN'),
      subtitle: `${stats.inStockProducts} in stock`,
      icon: <Package className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-emerald-50/40 to-teal-50/70 border-emerald-200/80',
      topStripe: 'from-emerald-400 via-teal-500 to-cyan-500',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/30',
      accentText: 'text-emerald-700',
      onClick: () => onNavigateTab('categories')
    },
    {
      title: 'Total Categories',
      value: stats.totalCategories.toLocaleString('en-IN'),
      subtitle: 'Supermarket departments',
      icon: <Grid className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-teal-50/40 to-cyan-50/70 border-teal-200/80',
      topStripe: 'from-teal-400 via-cyan-500 to-sky-500',
      iconBg: 'bg-gradient-to-br from-teal-500 to-cyan-600 shadow-cyan-500/30',
      accentText: 'text-teal-700',
      onClick: () => onNavigateTab('categories')
    },
    {
      title: 'Total Inventory',
      value: stats.totalStockUnits.toLocaleString('en-IN'),
      subtitle: `Value ${formatINR(stats.totalInventoryValue)}`,
      icon: <Boxes className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-indigo-50/40 to-blue-50/70 border-indigo-200/80',
      topStripe: 'from-indigo-400 via-blue-500 to-cyan-500',
      iconBg: 'bg-gradient-to-br from-indigo-500 to-blue-600 shadow-indigo-500/30',
      accentText: 'text-indigo-700',
      onClick: () => onNavigateTab('inventory')
    },
    {
      title: 'Total Orders',
      value: (stats.totalOrders ?? orders.length).toLocaleString('en-IN'),
      subtitle: 'Click to manage orders',
      icon: <ShoppingBag className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-sky-50/40 to-indigo-50/70 border-sky-200/80',
      topStripe: 'from-sky-400 via-blue-500 to-indigo-500',
      iconBg: 'bg-gradient-to-br from-sky-500 to-indigo-600 shadow-sky-500/30',
      accentText: 'text-sky-700',
      onClick: () => setSubView('orders')
    },
    {
      title: 'Pending Orders',
      value: (stats.pendingOrders ?? 0).toLocaleString('en-IN'),
      subtitle: 'Awaiting delivery',
      icon: <Clock className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-amber-50/40 to-orange-50/70 border-amber-200/80',
      topStripe: 'from-amber-400 via-orange-500 to-rose-400',
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/30',
      accentText: 'text-amber-700',
      onClick: () => setSubView('orders')
    },
    {
      title: 'Completed Orders',
      value: (stats.completedOrders ?? 0).toLocaleString('en-IN'),
      subtitle: 'Successfully delivered',
      icon: <CheckCircle2 className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-green-50/40 to-emerald-50/70 border-emerald-200/80',
      topStripe: 'from-green-400 via-emerald-500 to-teal-500',
      iconBg: 'bg-gradient-to-br from-green-500 to-emerald-600 shadow-emerald-500/30',
      accentText: 'text-emerald-700',
      onClick: () => setSubView('orders')
    },
    {
      title: 'Total Sales',
      value: formatINR(stats.totalSales ?? 0),
      subtitle: 'Active & delivered COD orders',
      icon: <IndianRupee className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-violet-50/40 to-purple-50/70 border-violet-200/80',
      topStripe: 'from-violet-500 via-purple-500 to-fuchsia-500',
      iconBg: 'bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-violet-500/30',
      accentText: 'text-violet-700',
      onClick: () => setSubView('orders')
    },
    {
      title: 'Low Stock Products',
      value: stats.lowStockProducts.toLocaleString('en-IN'),
      subtitle: '10 or fewer units left',
      icon: <AlertTriangle className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-orange-50/40 to-amber-50/70 border-orange-200/80',
      topStripe: 'from-orange-400 via-amber-500 to-yellow-500',
      iconBg: 'bg-gradient-to-br from-orange-500 to-amber-600 shadow-orange-500/30',
      accentText: 'text-orange-700',
      onClick: () => onNavigateTab('inventory')
    },
    {
      title: 'Out of Stock Products',
      value: stats.outOfStockProducts.toLocaleString('en-IN'),
      subtitle: 'Needs restocking',
      icon: <XCircle className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-rose-50/40 to-pink-50/70 border-rose-200/80',
      topStripe: 'from-rose-500 via-pink-500 to-red-500',
      iconBg: 'bg-gradient-to-br from-rose-500 to-pink-600 shadow-rose-500/30',
      accentText: 'text-rose-700',
      onClick: () => onNavigateTab('inventory')
    },
    {
      title: 'Active Offers',
      value: stats.activeOffersCount.toLocaleString('en-IN'),
      subtitle: 'Live store deals',
      icon: <Percent className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-fuchsia-50/40 to-pink-50/70 border-fuchsia-200/80',
      topStripe: 'from-fuchsia-500 via-pink-500 to-rose-500',
      iconBg: 'bg-gradient-to-br from-fuchsia-500 to-rose-500 shadow-fuchsia-500/30',
      accentText: 'text-fuchsia-700',
      onClick: () => onNavigateTab('offers')
    },
    {
      title: 'Total Notifications',
      value: stats.totalNotificationsSent.toLocaleString('en-IN'),
      subtitle: 'Customer alerts sent',
      icon: <Bell className="w-5 h-5 text-white" />,
      cardGradient: 'from-white via-purple-50/40 to-indigo-50/70 border-purple-200/80',
      topStripe: 'from-purple-500 via-indigo-500 to-blue-500',
      iconBg: 'bg-gradient-to-br from-purple-500 to-indigo-600 shadow-purple-500/30',
      accentText: 'text-purple-700',
      onClick: () => onNavigateTab('notifications')
    }
  ];

  const activeDoughnut = hoveredDoughnutIdx !== null ? doughnutSlices[hoveredDoughnutIdx] : null;
  const activeBar = hoveredBarIdx !== null ? stats.categoryBreakdown[hoveredBarIdx] : null;

  return (
    <div className="space-y-6">
      {/* Colorful Animated Header + Overview / Orders Switcher */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 p-5 sm:p-6 text-white shadow-lg shadow-emerald-900/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/3 w-48 h-48 rounded-full bg-cyan-300/15 blur-2xl" />

        <div className="relative z-10">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {subView === 'analytics' ? 'Supermarket Overview' : 'Customer Orders Management'}
          </h1>
          <p className="text-xs text-emerald-50/90 mt-1">
            Live MongoDB aggregation analytics, inventory health, and COD order fulfilment.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <div className="inline-flex bg-white/15 backdrop-blur-md p-1 rounded-2xl border border-white/25">
            <button
              type="button"
              onClick={() => setSubView('analytics')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer transition-all ${
                subView === 'analytics'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Overview & Charts</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('orders')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer transition-all ${
                subView === 'orders'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Customer Orders ({orders.length})</span>
            </button>
          </div>

          <div className="inline-flex items-center space-x-2 px-3 py-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-lime-300 animate-pulse" />
            <Wifi className="w-3.5 h-3.5" />
            <span>{stats.connectedBrowsers} Live</span>
          </div>
        </div>
      </motion.div>

      {subView === 'orders' ? (
        <AdminOrdersPanel orders={orders} onRefresh={onRefresh} onNotice={onNotice} />
      ) : (
        <>
          {/* Animated Colorful Statistic Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiCards.map((card, idx) => (
              <motion.button
                key={card.title}
                type="button"
                onClick={card.onClick}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.03 }}
                whileHover={{ y: -4, scale: 1.015 }}
                whileTap={{ scale: 0.99 }}
                className={`relative overflow-hidden text-left bg-gradient-to-br ${card.cardGradient} rounded-2xl border p-5 shadow-sm hover:shadow-xl transition-shadow cursor-pointer flex flex-col justify-between`}
              >
                <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.topStripe}`} />
                <div className="flex items-start justify-between gap-3 pt-0.5">
                  <div>
                    <div className="text-xs font-bold text-slate-500">{card.title}</div>
                    <div className="text-2xl font-extrabold text-slate-900 mt-1.5 tracking-tight">
                      {card.value}
                    </div>
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-md ${card.iconBg}`}
                  >
                    {card.icon}
                  </div>
                </div>
                <div className={`text-[11px] font-bold mt-3 ${card.accentText}`}>
                  {card.subtitle}
                </div>
              </motion.button>
            ))}
          </div>

          {/* Orders & Sales Aggregation Charts: Daily Orders + Monthly Sales */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Daily Orders Chart */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="lg:col-span-6 bg-white/95 backdrop-blur-sm rounded-3xl border border-sky-100 p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                    Daily Orders
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Orders placed per day from MongoDB aggregation
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-[11px] font-bold shadow-xs">
                  {stats.totalOrders ?? 0} Total
                </span>
              </div>

              {(stats.dailyOrders || []).length > 0 ? (
                <div className="h-44 flex items-end gap-2 border-b border-l border-slate-200 px-3 pb-1 pt-4">
                  {stats.dailyOrders.map((d, idx) => {
                    const hPct = Math.max(8, Math.round((d.orders / maxDailyOrders) * 100));
                    return (
                      <div key={d.date} className="flex-1 h-full flex flex-col justify-end items-center group">
                        <div className="text-[10px] font-bold text-indigo-700 mb-1">
                          {d.orders}
                        </div>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${hPct}%` }}
                          transition={{ duration: 0.5, delay: idx * 0.05 }}
                          className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-indigo-600 via-sky-500 to-cyan-400 shadow-sm group-hover:brightness-110 transition-all"
                          title={`${d.date}: ${d.orders} orders (${formatINR(d.sales)})`}
                        />
                        <div className="text-[9px] text-slate-500 font-semibold mt-1 truncate max-w-full">
                          {d.date.slice(5)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="h-44 rounded-2xl bg-gradient-to-br from-sky-50/60 to-indigo-50/50 border border-sky-100 flex items-center justify-center text-xs text-slate-500 font-semibold">
                  No daily orders recorded yet. Place a customer order to see live chart data.
                </div>
              )}
            </motion.div>

            {/* Monthly Sales Chart */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.15 }}
              className="lg:col-span-6 bg-white/95 backdrop-blur-sm rounded-3xl border border-violet-100 p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                    Monthly Sales
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Monthly revenue in INR (₹) from MongoDB aggregation
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white text-[11px] font-bold shadow-xs">
                  {formatINR(stats.totalSales ?? 0)}
                </span>
              </div>

              {(stats.monthlySales || []).length > 0 ? (
                <div className="h-44 flex items-end gap-3 border-b border-l border-slate-200 px-3 pb-1 pt-4">
                  {stats.monthlySales.map((m, idx) => {
                    const hPct = Math.max(8, Math.round((m.sales / maxMonthlySales) * 100));
                    return (
                      <div key={m.month} className="flex-1 h-full flex flex-col justify-end items-center group">
                        <div className="text-[10px] font-bold text-fuchsia-700 mb-1">
                          {formatINR(m.sales)}
                        </div>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${hPct}%` }}
                          transition={{ duration: 0.5, delay: idx * 0.06 }}
                          className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-violet-600 via-fuchsia-500 to-pink-400 shadow-sm group-hover:brightness-110 transition-all"
                          title={`${m.month}: ${formatINR(m.sales)} (${m.orders} orders)`}
                        />
                        <div className="text-[10px] text-slate-500 font-semibold mt-1">
                          {m.month}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="h-44 rounded-2xl bg-gradient-to-br from-violet-50/60 to-fuchsia-50/50 border border-violet-100 flex items-center justify-center text-xs text-slate-500 font-semibold">
                  No monthly sales recorded yet.
                </div>
              )}
            </motion.div>
          </div>

          {/* Best Selling Products & Category-wise Sales */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Best Selling Products */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.18 }}
              className="lg:col-span-6 bg-white/95 backdrop-blur-sm rounded-3xl border border-amber-100 p-6 shadow-sm space-y-4"
            >
              <div>
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Best Selling Products
                </h2>
                <p className="text-[11px] text-slate-400">
                  Top products ranked by units sold across non-cancelled orders
                </p>
              </div>

              {(stats.bestSellingProducts || []).length > 0 ? (
                <div className="space-y-3">
                  {stats.bestSellingProducts.map((item, idx) => {
                    const wPct = Math.max(8, Math.round((item.soldQuantity / maxBestQty) * 100));
                    return (
                      <div key={item.productId} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-800 truncate">{item.name}</span>
                          <span className="text-amber-700 shrink-0">
                            {item.soldQuantity} sold · {formatINR(item.revenue)}
                          </span>
                        </div>
                        <div className="h-2.5 bg-amber-50 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${wPct}%` }}
                            transition={{ duration: 0.55, delay: idx * 0.05 }}
                            className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-slate-400 font-semibold">
                  No product sales data yet.
                </div>
              )}
            </motion.div>

            {/* Category-wise Sales */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.22 }}
              className="lg:col-span-6 bg-white/95 backdrop-blur-sm rounded-3xl border border-teal-100 p-6 shadow-sm space-y-4"
            >
              <div>
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Category-wise Sales
                </h2>
                <p className="text-[11px] text-slate-400">
                  Revenue & units sold by supermarket department
                </p>
              </div>

              {(stats.categorySales || []).length > 0 ? (
                <div className="space-y-3">
                  {stats.categorySales.map((cat, idx) => {
                    const wPct = Math.max(8, Math.round((cat.revenue / maxCatRevenue) * 100));
                    return (
                      <div key={cat.categoryId} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-800 truncate">{cat.name}</span>
                          <span className="text-teal-700 shrink-0">
                            {cat.unitsSold} units · {formatINR(cat.revenue)}
                          </span>
                        </div>
                        <div className="h-2.5 bg-teal-50 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${wPct}%` }}
                            transition={{ duration: 0.55, delay: idx * 0.05 }}
                            className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-slate-400 font-semibold">
                  No category sales recorded yet.
                </div>
              )}
            </motion.div>
          </div>

          {/* Products by Category (Doughnut) & Stock Availability (Pie) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.24 }}
              className="lg:col-span-7 bg-white/95 backdrop-blur-sm rounded-3xl border border-emerald-100 p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                    Products by Category
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Doughnut breakdown across all {stats.totalCategories} departments
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[11px] font-bold shadow-xs">
                  {stats.totalProducts} SKUs
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-5 flex flex-col items-center justify-center">
                  <svg viewBox="0 0 220 220" className="w-44 h-44 overflow-visible drop-shadow-xs">
                    {doughnutSlices.map((slice, idx) => {
                      const isHovered = hoveredDoughnutIdx === idx;
                      return (
                        <path
                          key={slice.name}
                          d={describeArcSlice(
                            110,
                            110,
                            isHovered ? 97 : 90,
                            56,
                            slice.start,
                            slice.end
                          )}
                          fill={slice.color}
                          stroke="#ffffff"
                          strokeWidth={2}
                          className="transition-all duration-200 cursor-pointer"
                          onMouseEnter={() => setHoveredDoughnutIdx(idx)}
                          onMouseLeave={() => setHoveredDoughnutIdx(null)}
                        />
                      );
                    })}
                    <circle cx="110" cy="110" r="52" fill="#ffffff" />
                    <text
                      x="110"
                      y="104"
                      textAnchor="middle"
                      className="fill-slate-900 font-extrabold text-xl"
                    >
                      {activeDoughnut ? activeDoughnut.count : stats.totalProducts}
                    </text>
                    <text
                      x="110"
                      y="122"
                      textAnchor="middle"
                      className="fill-slate-500 font-semibold text-[10px]"
                    >
                      {activeDoughnut ? `${activeDoughnut.pct}% SKUs` : 'Total SKUs'}
                    </text>
                  </svg>
                  <div className="h-5 text-center text-[11px] font-bold text-emerald-700 mt-1 truncate max-w-full">
                    {activeDoughnut
                      ? `${activeDoughnut.name} (${activeDoughnut.count})`
                      : 'Hover slice for details'}
                  </div>
                </div>

                <div className="sm:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
                  {doughnutSlices.map((slice, idx) => (
                    <div
                      key={slice.name}
                      onMouseEnter={() => setHoveredDoughnutIdx(idx)}
                      onMouseLeave={() => setHoveredDoughnutIdx(null)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[11px] cursor-pointer transition-colors ${
                        hoveredDoughnutIdx === idx
                          ? 'bg-gradient-to-r from-emerald-50 to-teal-50 font-bold'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center space-x-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className="truncate text-slate-700">{slice.name}</span>
                      </div>
                      <span className="font-bold text-slate-900 shrink-0">{slice.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.28 }}
              className="lg:col-span-5 bg-white/95 backdrop-blur-sm rounded-3xl border border-emerald-100 p-6 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div>
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Stock Availability
                </h2>
                <p className="text-[11px] text-slate-400">
                  Healthy vs Low Stock vs Out of Stock SKUs
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5 justify-center py-2">
                <svg viewBox="0 0 200 200" className="w-40 h-40 shrink-0 overflow-visible drop-shadow-xs">
                  {stockPieSlices.map((slice, idx) => {
                    const isHovered = hoveredPieIdx === idx;
                    return (
                      <path
                        key={slice.label}
                        d={describeArcSlice(100, 100, isHovered ? 88 : 82, 0, slice.start, slice.end)}
                        fill={slice.color}
                        stroke="#ffffff"
                        strokeWidth={2.5}
                        className="transition-all duration-200 cursor-pointer"
                        onMouseEnter={() => setHoveredPieIdx(idx)}
                        onMouseLeave={() => setHoveredPieIdx(null)}
                      />
                    );
                  })}
                </svg>

                <div className="space-y-2 w-full">
                  {stockPieSlices.map((slice, idx) => (
                    <div
                      key={slice.label}
                      onMouseEnter={() => setHoveredPieIdx(idx)}
                      onMouseLeave={() => setHoveredPieIdx(null)}
                      className={`p-2.5 rounded-xl border bg-gradient-to-r ${slice.pill} text-xs flex items-center justify-between transition-transform hover:scale-[1.02] cursor-pointer`}
                    >
                      <div className="flex items-center space-x-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className="font-bold text-slate-700">{slice.label}</span>
                      </div>
                      <span className="font-extrabold text-slate-900">
                        {slice.count} ({slice.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Inventory Overview Colorful Bar Chart */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.3 }}
            className="bg-white/95 backdrop-blur-sm rounded-3xl border border-emerald-100 p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Inventory Overview
                </h2>
                <p className="text-[11px] text-slate-400">
                  Stock units across all {stats.totalCategories} supermarket categories
                </p>
              </div>
              <div className="text-xs font-bold text-white bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-3.5 py-1.5 rounded-xl shadow-xs">
                {activeBar
                  ? `${activeBar.name}: ${activeBar.stock} units (${activeBar.count} SKUs)`
                  : `Total Stock: ${stats.totalStockUnits.toLocaleString('en-IN')} units`}
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="min-w-[740px] pt-4">
                <div className="relative h-52 flex items-end justify-between gap-2 border-b border-l border-slate-200 pl-3 pr-2 pb-1">
                  {stats.categoryBreakdown.map((cat, idx) => {
                    const heightPct = Math.max(4, Math.round((cat.stock / maxStock) * 100));
                    const isHovered = hoveredBarIdx === idx;
                    const color = CHART_PALETTE[idx % CHART_PALETTE.length];
                    return (
                      <div
                        key={cat.name}
                        onMouseEnter={() => setHoveredBarIdx(idx)}
                        onMouseLeave={() => setHoveredBarIdx(null)}
                        className="relative z-10 flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
                      >
                        <div className="text-[10px] font-bold text-slate-600 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {cat.stock}
                        </div>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${heightPct}%` }}
                          transition={{ duration: 0.5, delay: idx * 0.025 }}
                          className={`w-full max-w-[26px] rounded-t-lg transition-all duration-200 ${
                            isHovered ? 'scale-x-110 shadow-lg brightness-110' : 'opacity-90'
                          }`}
                          style={{
                            background: `linear-gradient(180deg, ${color} 0%, ${color}CC 100%)`
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-start justify-between gap-2 pl-3 pr-2 pt-2">
                  {stats.categoryBreakdown.map((cat, idx) => (
                    <div
                      key={cat.name}
                      className={`flex-1 text-center text-[9px] font-semibold leading-tight line-clamp-2 ${
                        hoveredBarIdx === idx ? 'text-emerald-700 font-bold' : 'text-slate-500'
                      }`}
                    >
                      {cat.name.split(' ')[0]}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Recent Product & Order Activities */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.34 }}
            className="bg-white/95 backdrop-blur-sm rounded-3xl border border-indigo-100 p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Recent Store & Product Activities
                </h2>
                <p className="text-[11px] text-slate-400">
                  Live MongoDB audit log with date and time
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubView('orders')}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-50 to-sky-50 hover:from-indigo-500 hover:to-sky-500 text-indigo-700 hover:text-white border border-indigo-200 text-xs font-bold transition-all cursor-pointer"
              >
                View All Orders ({orders.length}) →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {stats.recentActivities.slice(0, 8).map((act, idx) => {
                const meta = mapActivityMeta(act);
                const dt = new Date(act.timestamp);
                const dateStr = dt.toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                });
                const timeStr = dt.toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit'
                });

                return (
                  <motion.div
                    key={act.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.03 }}
                    whileHover={{ y: -2 }}
                    className="p-3.5 rounded-2xl border border-slate-100 bg-gradient-to-r from-white to-slate-50/90 hover:border-emerald-200 hover:shadow-md transition-all flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start space-x-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${meta.iconBg}`}
                      >
                        {meta.icon}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <p className="text-xs font-semibold text-slate-800 leading-snug">
                          {act.summary}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 text-[10px] text-slate-400 font-semibold whitespace-nowrap">
                      <div className="text-slate-600 font-bold">{dateStr}</div>
                      <div>{timeStr}</div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
};
