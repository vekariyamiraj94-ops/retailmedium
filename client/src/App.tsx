import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Routes, Route, Navigate, Link, useNavigate, Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AdminUser,
  NotificationItem,
  CustomerPreferences,
  HomepageSettings,
  CompanyInfoSettings
} from '@supermarket/shared';
import { Sparkles, CheckCircle2, MapPin, Phone, Mail, Clock, Store } from 'lucide-react';
import { api, getStoredAdminToken, clearStoredAdminToken } from './api/client';
import { getCustomerId } from './utils/customerIdentity';
import { useSocket } from './hooks/useSocket';
import { CustomerHeader } from './components/CustomerHeader';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CustomerNotificationsPage } from './pages/CustomerNotificationsPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { CartProvider, useCart } from './context/CartContext';

interface CustomerLayoutProps {
  unreadCount: number;
  isAdminLoggedIn: boolean;
  companyInfo: CompanyInfoSettings | null;
  homepageSettings: HomepageSettings | null;
  catchupNotice: string | null;
  liveToast: NotificationItem | null;
  onDismissToast: () => void;
}

const CustomerLayout: React.FC<CustomerLayoutProps> = ({
  unreadCount,
  isAdminLoggedIn,
  companyInfo,
  homepageSettings,
  catchupNotice,
  liveToast,
  onDismissToast
}) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EDFBF3] via-[#F4F8FF] to-[#F8F3FF] relative flex flex-col">
      {/* Subtle Ambient Colorful Backdrop Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-emerald-200/25 blur-3xl" />
        <div className="absolute top-1/3 -right-32 w-[26rem] h-[26rem] rounded-full bg-cyan-200/25 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-[28rem] h-[28rem] rounded-full bg-indigo-200/20 blur-3xl" />
      </div>

      <CustomerHeader
        unreadCount={unreadCount}
        isAdminLoggedIn={isAdminLoggedIn}
        storeName={companyInfo?.storeName}
        tagline={companyInfo?.tagline}
        announcementEnabled={homepageSettings?.announcementEnabled}
        announcementText={homepageSettings?.announcementText}
      />

      {catchupNotice && (
        <div className="relative z-10 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white text-xs font-bold py-2 px-4 text-center flex items-center justify-center space-x-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4" />
          <span>{catchupNotice}</span>
        </div>
      )}

      <AnimatePresence>
        {liveToast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            onClick={() => {
              onDismissToast();
              navigate('/notifications');
            }}
            className="fixed bottom-6 right-6 z-50 max-w-sm bg-slate-900/95 backdrop-blur-xl text-white rounded-2xl shadow-2xl p-4 border border-emerald-500/30 flex items-start space-x-3 cursor-pointer hover:bg-slate-800 transition-colors"
          >
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl text-white shrink-0 shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider">
                New Store Notification
              </div>
              <div className="text-xs font-bold text-white truncate mt-0.5">{liveToast.title}</div>
              <div className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">
                {liveToast.message}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <Outlet />
      </main>

      <footer className="relative z-10 bg-white/90 backdrop-blur-md border-t border-emerald-100 mt-auto">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-500 via-50% to-indigo-500" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-600">
          <div className="space-y-2.5">
            <div className="font-extrabold text-slate-900 text-sm flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs">
                <Store className="w-4 h-4" />
              </span>
              <span>{companyInfo?.storeName || 'Retailmedium'} Supermarket</span>
            </div>
            <p className="text-slate-500 leading-relaxed">
              {companyInfo?.tagline || 'Your Friendly Indian Neighbourhood Supermarket'} — 18 aisles, verified INR (₹) pricing, and live store deals.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">
              Quick Links
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-semibold">
              <Link to="/" className="hover:text-emerald-700 transition-colors">Home</Link>
              <Link to="/products" className="hover:text-emerald-700 transition-colors">Products</Link>
              <Link to="/categories" className="hover:text-emerald-700 transition-colors">Categories</Link>
              <Link to="/cart" className="hover:text-emerald-700 transition-colors">Cart</Link>
              <Link to="/notifications" className="hover:text-emerald-700 transition-colors">Notifications</Link>
              <Link to="/about" className="hover:text-emerald-700 transition-colors">About Us</Link>
              <Link to="/contact" className="hover:text-emerald-700 transition-colors">Contact Us</Link>
            </div>
          </div>

          <div className="space-y-2 text-[11px]">
            <div className="font-extrabold text-slate-900 uppercase tracking-wider">Store Contact</div>
            <div className="flex items-center space-x-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{companyInfo?.address || '42 MG Road, Indiranagar, Bengaluru'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Phone className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>{companyInfo?.phone || '+91 80 4123 7890'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>{companyInfo?.email || 'support@retailmedium.in'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{companyInfo?.openingHours || '7:00 AM – 10:30 PM Daily'}</span>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-emerald-50/60 via-slate-50 to-indigo-50/60 border-t border-slate-100 py-3 px-4 text-center text-[11px] text-slate-500 font-medium">
          © {new Date().getFullYear()} {companyInfo?.storeName || 'Retailmedium'} Neighbourhood Supermarket. Prices displayed in Indian Rupees (₹ INR).
        </div>
      </footer>
    </div>
  );
};

interface ProtectedAdminRouteProps {
  authChecked: boolean;
  adminUser: AdminUser | null;
  onAdminUpdated: (admin: AdminUser) => void;
  onCmsUpdated: () => Promise<void>;
  onLogout: () => Promise<void>;
}

const ProtectedAdminRoute: React.FC<ProtectedAdminRouteProps> = ({
  authChecked,
  adminUser,
  onAdminUpdated,
  onCmsUpdated,
  onLogout
}) => {
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs font-bold text-slate-500">
        Verifying administrator session...
      </div>
    );
  }
  if (!adminUser) {
    return <Navigate to="/admin/login" replace />;
  }
  return (
    <AdminDashboardPage
      admin={adminUser}
      onAdminUpdated={onAdminUpdated}
      onCmsUpdated={onCmsUpdated}
      onLogout={onLogout}
    />
  );
};

const AppShell: React.FC = () => {
  const customerId = useMemo(() => getCustomerId(), []);
  const navigate = useNavigate();
  const { syncCartWithDatabase } = useCart();

  // Strictly verified Admin auth state (never auto-login without valid backend JWT)
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Storefront CMS content
  const [homepageSettings, setHomepageSettings] = useState<HomepageSettings | null>(null);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfoSettings | null>(null);
  const [catalogVersion, setCatalogVersion] = useState(0);

  // Customer real-time notifications state
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(true);
  const [preferences, setPreferences] = useState<CustomerPreferences | null>(null);
  const [liveToast, setLiveToast] = useState<NotificationItem | null>(null);

  // Verify existing admin JWT strictly against backend on startup / page refresh
  useEffect(() => {
    const token = getStoredAdminToken();
    if (!token) {
      setAdminUser(null);
      setAuthChecked(true);
      return;
    }
    api
      .getAdminMe()
      .then((res) => setAdminUser(res.admin))
      .catch(() => {
        clearStoredAdminToken();
        setAdminUser(null);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  const loadSiteCms = useCallback(async () => {
    try {
      const [hp, comp] = await Promise.all([api.getHomepageSettings(), api.getCompanyInfo()]);
      setHomepageSettings(hp);
      setCompanyInfo(comp);
    } catch (err) {
      console.error('Failed to load storefront CMS settings:', err);
    }
  }, []);

  useEffect(() => {
    loadSiteCms();
  }, [loadSiteCms]);

  // Fetch customer notifications & preferences
  const fetchCustomerNotifications = useCallback(async () => {
    try {
      setNotifLoading(true);
      const res = await api.getNotifications({ customerId, limit: 100 });
      setNotifications(res.items);
      setUnreadCount(res.unreadCount);
    } catch (err) {
      console.error('Failed to load customer notifications:', err);
    } finally {
      setNotifLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    fetchCustomerNotifications();
    api.getPreferences(customerId).then(setPreferences).catch(console.error);
  }, [customerId, fetchCustomerNotifications]);

  // Show native desktop notification via Service Worker if permission granted & enabled
  const triggerLocalPushIfEnabled = useCallback(
    async (notif: NotificationItem) => {
      if (!preferences?.push || !notif.channels.push) return;
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration('/sw.js');
          if (reg) {
            await reg.showNotification(notif.title, {
              body: notif.message,
              icon: notif.imageUrl || '/favicon.ico',
              tag: notif.id
            });
            return;
          }
        }
        new Notification(notif.title, { body: notif.message });
      } catch {
        // Gracefully ignore if browser blocks background notification
      }
    },
    [preferences]
  );

  // Real-time Socket.IO handlers with strict deduplication
  const handleNewNotification = useCallback(
    (incoming: NotificationItem) => {
      let added = false;
      setNotifications((prev) => {
        if (prev.some((n) => n.id === incoming.id)) return prev;
        added = true;
        return [{ ...incoming, isRead: false, readAt: null }, ...prev];
      });
      if (added) {
        setUnreadCount((prev) => prev + 1);
      }

      if (!preferences || preferences.inApp !== false) {
        setLiveToast(incoming);
        setTimeout(() => setLiveToast(null), 5000);
      }

      triggerLocalPushIfEnabled(incoming);
    },
    [preferences, triggerLocalPushIfEnabled]
  );

  const handleNotificationUpdated = useCallback((updated: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === updated.id ? { ...updated, isRead: n.isRead, readAt: n.readAt } : n
      )
    );
  }, []);

  const handleNotificationsDeleted = useCallback((deletedIds: string[]) => {
    setNotifications((prev) => {
      const remaining = prev.filter((n) => !deletedIds.includes(n.id));
      setUnreadCount(remaining.filter((n) => !n.isRead).length);
      return remaining;
    });
  }, []);

  const handleSyncCatchup = useCallback((missed: NotificationItem[], missedCount: number) => {
    if (missedCount === 0) return;
    setNotifications((prev) => {
      const existingIds = new Set(prev.map((n) => n.id));
      const uniqueNew = missed.filter((item) => !existingIds.has(item.id));
      if (uniqueNew.length === 0) return prev;

      const merged = [...uniqueNew, ...prev];
      merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const addedUnread = uniqueNew.filter((i) => !i.isRead).length;
      if (addedUnread > 0) {
        setUnreadCount((u) => u + addedUnread);
      }
      return merged;
    });
  }, []);

  const handleNotificationsRead = useCallback((markedIds: string[], newUnreadCount: number) => {
    setNotifications((prev) =>
      prev.map((n) =>
        markedIds.includes(n.id) ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
      )
    );
    setUnreadCount(newUnreadCount);
  }, []);

  const handleCatalogUpdated = useCallback(() => {
    setCatalogVersion((v) => v + 1);
    syncCartWithDatabase();
  }, [syncCartWithDatabase]);

  const { connected, latencyMs, catchupNotice, simulateDrop } = useSocket({
    customerId,
    onNewNotification: handleNewNotification,
    onNotificationUpdated: handleNotificationUpdated,
    onNotificationsDeleted: handleNotificationsDeleted,
    onSyncCatchup: handleSyncCatchup,
    onNotificationsRead: handleNotificationsRead,
    onPreferencesUpdated: setPreferences,
    onCatalogUpdated: handleCatalogUpdated
  });

  // Mark individual notification read
  const handleMarkSingleRead = useCallback(
    async (notificationId: string) => {
      const target = notifications.find((n) => n.id === notificationId);
      if (!target || target.isRead) return;

      const readBeforeTimestamp = new Date().toISOString();
      const idempotencyKey = `single-${notificationId}-${Date.now()}`;

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId ? { ...n, isRead: true, readAt: readBeforeTimestamp } : n
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      try {
        await api.markRead({
          customerId,
          notificationIds: [notificationId],
          readBeforeTimestamp,
          idempotencyKey
        });
      } catch {
        fetchCustomerNotifications();
      }
    },
    [customerId, notifications, fetchCustomerNotifications]
  );

  // Mark all read with timestamp fencing
  const handleMarkAllRead = useCallback(async () => {
    const readBeforeTimestamp = new Date().toISOString();
    const boundaryMs = new Date(readBeforeTimestamp).getTime();
    const idempotencyKey = `all-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    let optimisticMarked = 0;
    setNotifications((prev) =>
      prev.map((n) => {
        if (n.isRead) return n;
        if (new Date(n.createdAt).getTime() <= boundaryMs) {
          optimisticMarked++;
          return { ...n, isRead: true, readAt: readBeforeTimestamp };
        }
        return n;
      })
    );
    setUnreadCount((prev) => Math.max(0, prev - optimisticMarked));

    try {
      await api.markRead({
        customerId,
        markAll: true,
        readBeforeTimestamp,
        idempotencyKey
      });
    } catch {
      fetchCustomerNotifications();
    }
  }, [customerId, fetchCustomerNotifications]);

  // Logout clears token & session state and redirects to /admin/login
  const handleAdminLogout = useCallback(async () => {
    await api.adminLogout();
    clearStoredAdminToken();
    setAdminUser(null);
    navigate('/admin/login', { replace: true });
  }, [navigate]);

  return (
    <Routes>
      {/* Public Customer Website Routes */}
      <Route
        element={
          <CustomerLayout
            unreadCount={unreadCount}
            isAdminLoggedIn={!!adminUser}
            companyInfo={companyInfo}
            homepageSettings={homepageSettings}
            catchupNotice={catchupNotice}
            liveToast={liveToast}
            onDismissToast={() => setLiveToast(null)}
          />
        }
      >
        <Route
          path="/"
          element={
            <HomePage
              unreadCount={unreadCount}
              homepageSettings={homepageSettings}
              companyInfo={companyInfo}
              notifications={notifications}
              catalogVersion={catalogVersion}
            />
          }
        />
        <Route path="/products" element={<ProductsPage catalogVersion={catalogVersion} />} />
        <Route
          path="/products/:productId"
          element={<ProductDetailPage catalogVersion={catalogVersion} />}
        />
        <Route path="/categories" element={<CategoriesPage catalogVersion={catalogVersion} />} />
        <Route
          path="/notifications"
          element={
            <CustomerNotificationsPage
              customerId={customerId}
              notifications={notifications}
              unreadCount={unreadCount}
              loading={notifLoading}
              socketConnected={connected}
              latencyMs={latencyMs}
              onSimulateDrop={simulateDrop}
              onMarkSingleRead={handleMarkSingleRead}
              onMarkAllRead={handleMarkAllRead}
              onRefresh={fetchCustomerNotifications}
              onPreferencesSaved={setPreferences}
            />
          }
        />
        <Route path="/about" element={<AboutPage companyInfo={companyInfo} />} />
        <Route path="/contact" element={<ContactPage companyInfo={companyInfo} />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage customerId={customerId} />} />
        <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin/login"
        element={
          adminUser ? (
            <Navigate to="/admin" replace />
          ) : (
            <AdminLoginPage
              onLoginSuccess={(auth) => {
                setAdminUser(auth.admin);
                navigate('/admin', { replace: true });
              }}
            />
          )
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedAdminRoute
            authChecked={authChecked}
            adminUser={adminUser}
            onAdminUpdated={setAdminUser}
            onCmsUpdated={loadSiteCms}
            onLogout={handleAdminLogout}
          />
        }
      />
      <Route
        path="/admin/:tab"
        element={
          <ProtectedAdminRoute
            authChecked={authChecked}
            adminUser={adminUser}
            onAdminUpdated={setAdminUser}
            onCmsUpdated={loadSiteCms}
            onLogout={handleAdminLogout}
          />
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App: React.FC = () => (
  <CartProvider>
    <AppShell />
  </CartProvider>
);
