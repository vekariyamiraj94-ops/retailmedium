import React, { useState, useEffect, useCallback } from 'react';
import { Link, NavLink, useNavigate, useParams, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Grid,
  Boxes,
  Percent,
  LayoutTemplate,
  Bell,
  Info,
  Phone,
  Settings,
  UserCog,
  LogOut,
  Store,
  CheckCircle2,
  AlertTriangle,
  Menu,
  X,
  Sparkles
} from 'lucide-react';
import {
  AdminUser,
  AdminOverviewStats,
  Category,
  Product,
  Offer,
  Order,
  NotificationItem
} from '@supermarket/shared';
import { api } from '../api/client';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab';
import { AdminCategoriesTab } from '../components/admin/AdminCategoriesTab';
import { AdminInventoryTab } from '../components/admin/AdminInventoryTab';
import { AdminOffersTab } from '../components/admin/AdminOffersTab';
import { AdminNotificationsTab } from '../components/admin/AdminNotificationsTab';
import {
  AdminHomepageTab,
  AdminCompanyCmsTab,
  AdminNotificationSettingsTab,
  AdminProfileTab
} from '../components/admin/AdminCmsTabs';

type AdminTab =
  | 'overview'
  | 'categories'
  | 'inventory'
  | 'offers'
  | 'homepage'
  | 'notifications'
  | 'about'
  | 'contact'
  | 'settings'
  | 'profile';

const VALID_TABS: AdminTab[] = [
  'overview',
  'categories',
  'inventory',
  'offers',
  'homepage',
  'notifications',
  'about',
  'contact',
  'settings',
  'profile'
];

interface AdminDashboardPageProps {
  admin: AdminUser;
  onAdminUpdated: (admin: AdminUser) => void;
  onCmsUpdated: () => Promise<void>;
  onLogout: () => void | Promise<void>;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  admin,
  onAdminUpdated,
  onCmsUpdated,
  onLogout
}) => {
  const { tab } = useParams<{ tab?: string }>();
  const navigate = useNavigate();

  // Redirect legacy /admin/products route directly to Category Management
  if (tab === 'products') {
    return <Navigate to="/admin/categories" replace />;
  }

  const activeTab: AdminTab = VALID_TABS.includes(tab as AdminTab)
    ? (tab as AdminTab)
    : 'overview';

  const [stats, setStats] = useState<
    (AdminOverviewStats & { connectedCustomers: number; connectedBrowsers: number }) | null
  >(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setBannerMessage({ type, text });
    setTimeout(() => setBannerMessage(null), 5000);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [statsRes, catsRes, prodsRes, offersRes, ordersRes, notifsRes] = await Promise.all([
        api.getAdminStats(),
        api.getCategories({ includeDisabled: true }),
        api.getProducts({ includeUnavailable: 'true', sort: 'newest' }),
        api.getOffers({ includeDisabled: true }),
        api.getAdminOrders(),
        api.getNotifications({ limit: 200 })
      ]);
      setStats(statsRes);
      setCategories(catsRes);
      setProducts(prodsRes);
      setOffers(offersRes);
      setOrders(ordersRes);
      setNotifications(notifsRes.items);
    } catch (err: any) {
      showNotice('error', err.message || 'Failed to load admin dashboard data');
    }
  }, [showNotice]);

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 20000);
    return () => clearInterval(timer);
  }, [loadAll]);

  // Exact existing sidebar menu structure with ONLY Product Management removed
  const sidebarLinks: {
    key: AdminTab;
    to: string;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { key: 'overview', to: '/admin', label: 'Dashboard Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'categories', to: '/admin/categories', label: 'Category Management', icon: <Grid className="w-4 h-4" />, badge: categories.length },
    { key: 'inventory', to: '/admin/inventory', label: 'Inventory Management', icon: <Boxes className="w-4 h-4" />, badge: stats?.lowStockProducts },
    { key: 'offers', to: '/admin/offers', label: 'Offers & Discounts', icon: <Percent className="w-4 h-4" />, badge: offers.length },
    { key: 'homepage', to: '/admin/homepage', label: 'Homepage Management', icon: <LayoutTemplate className="w-4 h-4" /> },
    { key: 'notifications', to: '/admin/notifications', label: 'Notification Management', icon: <Bell className="w-4 h-4" />, badge: notifications.length },
    { key: 'about', to: '/admin/about', label: 'About Us Management', icon: <Info className="w-4 h-4" /> },
    { key: 'contact', to: '/admin/contact', label: 'Contact Info Management', icon: <Phone className="w-4 h-4" /> },
    { key: 'settings', to: '/admin/settings', label: 'Notification Settings', icon: <Settings className="w-4 h-4" /> },
    { key: 'profile', to: '/admin/profile', label: 'Admin Profile', icon: <UserCog className="w-4 h-4" /> }
  ];

  const handleNavigateTab = (nextTab: string) => {
    navigate(nextTab === 'overview' ? '/admin' : `/admin/${nextTab}`);
  };

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-gradient-to-br from-[#EBFBF3] via-[#F2F7FF] to-[#F8F2FF] relative flex flex-col md:flex-row">
      {/* Ambient Colorful Background Glow Orbs */}
      <div className="pointer-events-none fixed -top-28 -right-28 w-96 h-96 rounded-full bg-emerald-300/20 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-28 left-60 w-96 h-96 rounded-full bg-indigo-300/20 blur-3xl" />

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Fixed Non-Scrolling Sidebar on Desktop + Responsive Drawer on Mobile */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white/95 backdrop-blur-xl border-r border-emerald-100/90 flex flex-col justify-between shrink-0 transition-transform duration-200 md:static md:translate-x-0 md:h-screen md:sticky md:top-0 shadow-lg shadow-emerald-950/5 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex-1 flex flex-col justify-between min-h-0">
          <div className="px-4 py-3.5 border-b border-emerald-100/80 flex items-center justify-between shrink-0 bg-gradient-to-r from-emerald-50/70 via-teal-50/50 to-sky-50/50">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/25">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <div className="font-extrabold text-sm bg-gradient-to-r from-slate-900 to-emerald-800 bg-clip-text text-transparent leading-tight">
                  Retailmedium CMS
                </div>
                <div className="text-[11px] font-semibold text-emerald-700 truncate max-w-[160px]">
                  Admin: {admin.name}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-2.5 space-y-0.5 flex-1 flex flex-col justify-start">
            {sidebarLinks.map((item) => (
              <NavLink
                key={item.key}
                to={item.to}
                end={item.key === 'overview'}
                onClick={() => setMobileMenuOpen(false)}
                className={() =>
                  `w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 ${
                    activeTab === item.key
                      ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-md shadow-teal-500/25 translate-x-0.5'
                      : 'text-slate-600 hover:bg-gradient-to-r hover:from-emerald-50 hover:to-sky-50 hover:text-emerald-800 border border-transparent'
                  }`
                }
              >
                <div className="flex items-center space-x-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </div>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeTab === item.key
                        ? 'bg-white/25 text-white'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-3 border-t border-emerald-100/80 space-y-2 bg-white/90 shrink-0">
          <Link
            to="/"
            className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl bg-gradient-to-r from-slate-900 to-slate-800 hover:from-emerald-900 hover:to-slate-900 text-white text-xs font-bold transition-all shadow-xs"
          >
            <Store className="w-3.5 h-3.5 text-emerald-400" />
            <span>View Public Storefront</span>
          </Link>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 bg-gradient-to-r from-rose-50 to-pink-50 hover:from-rose-500 hover:to-pink-500 hover:text-white border border-rose-100 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Scrolls Independently */}
      <div className="flex-1 md:h-screen md:overflow-y-auto flex flex-col min-w-0 relative z-10">
        {/* Top Mobile Bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-emerald-100 px-4 py-3 flex items-center justify-between md:hidden shadow-2xs">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex items-center space-x-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1.5 rounded-xl shadow-xs"
          >
            <Menu className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <div className="font-extrabold text-xs bg-gradient-to-r from-emerald-700 to-indigo-700 bg-clip-text text-transparent">
            Retailmedium Admin
          </div>
          <Link to="/" className="text-xs font-bold text-emerald-700 flex items-center space-x-1">
            <Store className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </Link>
        </header>

        {/* Desktop Top Utility Strip */}
        <div className="hidden md:flex items-center justify-between px-6 py-3.5 bg-white/80 backdrop-blur-xl border-b border-emerald-100/90 sticky top-0 z-20 shadow-2xs">
          <div className="flex items-center space-x-2.5 text-xs">
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-200/70 font-extrabold text-emerald-800">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Retailmedium Control Centre</span>
            </span>
            <span className="text-slate-300">·</span>
            <span className="font-extrabold bg-gradient-to-r from-teal-700 to-indigo-600 bg-clip-text text-transparent">
              {sidebarLinks.find((l) => l.key === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => handleNavigateTab('notifications')}
              className="relative p-2 rounded-xl bg-gradient-to-br from-violet-50 to-fuchsia-50 hover:from-violet-100 hover:to-fuchsia-100 border border-violet-200/70 text-violet-700 transition-all cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.2 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 text-white text-[9px] font-bold shadow-xs">
                  {notifications.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavigateTab('profile')}
              className="flex items-center space-x-2.5 pl-1.5 pr-3.5 py-1 rounded-2xl bg-white hover:bg-gradient-to-r hover:from-emerald-50 hover:to-teal-50 border border-emerald-200/80 transition-all shadow-2xs cursor-pointer"
            >
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-indigo-500 text-white overflow-hidden flex items-center justify-center text-[11px] font-extrabold shadow-xs">
                {admin.avatarUrl ? (
                  <img src={admin.avatarUrl} alt={admin.name} className="w-full h-full object-cover" />
                ) : (
                  admin.name.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="text-left">
                <div className="text-[11px] font-extrabold text-slate-900 leading-none">
                  {admin.name}
                </div>
                <div className="text-[10px] text-teal-700 font-semibold">@{admin.username}</div>
              </div>
            </button>
          </div>
        </div>

        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          <AnimatePresence>
            {bannerMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center space-x-2 shadow-sm ${
                  bannerMessage.type === 'success'
                    ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200 text-emerald-800'
                    : 'bg-gradient-to-r from-rose-50 to-pink-50 border-rose-200 text-rose-800'
                }`}
              >
                {bannerMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{bannerMessage.text}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            {activeTab === 'overview' && (
              <AdminOverviewTab
                stats={stats}
                orders={orders}
                onRefresh={loadAll}
                onNotice={showNotice}
                onNavigateTab={handleNavigateTab}
              />
            )}

            {activeTab === 'categories' && (
              <AdminCategoriesTab
                categories={categories}
                products={products}
                onRefresh={loadAll}
                onNotice={showNotice}
              />
            )}

            {activeTab === 'inventory' && (
              <AdminInventoryTab products={products} onRefresh={loadAll} onNotice={showNotice} />
            )}

            {activeTab === 'offers' && (
              <AdminOffersTab
                offers={offers}
                products={products}
                onRefresh={loadAll}
                onNotice={showNotice}
              />
            )}

            {activeTab === 'homepage' && (
              <AdminHomepageTab
                categories={categories}
                products={products}
                onCmsUpdated={onCmsUpdated}
                onNotice={showNotice}
              />
            )}

            {activeTab === 'notifications' && (
              <AdminNotificationsTab
                notifications={notifications}
                onRefresh={loadAll}
                onNotice={showNotice}
              />
            )}

            {activeTab === 'about' && (
              <AdminCompanyCmsTab mode="about" onCmsUpdated={onCmsUpdated} onNotice={showNotice} />
            )}

            {activeTab === 'contact' && (
              <AdminCompanyCmsTab mode="contact" onCmsUpdated={onCmsUpdated} onNotice={showNotice} />
            )}

            {activeTab === 'settings' && (
              <AdminNotificationSettingsTab
                connectedBrowsers={stats?.connectedBrowsers ?? 0}
                connectedCustomers={stats?.connectedCustomers ?? 0}
              />
            )}

            {activeTab === 'profile' && (
              <AdminProfileTab
                admin={admin}
                onAdminUpdated={onAdminUpdated}
                onNotice={showNotice}
              />
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
};
