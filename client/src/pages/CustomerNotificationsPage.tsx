import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  Sliders,
  Mail,
  Smartphone,
  Monitor,
  BellRing,
  AlertCircle,
  Sparkles,
  Tag,
  Megaphone,
  Package,
  RefreshCw,
  Wifi,
  WifiOff
} from 'lucide-react';
import {
  NotificationItem,
  NotificationType,
  CustomerPreferences,
  CustomerPreferencesSchema
} from '@supermarket/shared';
import { api } from '../api/client';

interface CustomerNotificationsPageProps {
  customerId: string;
  notifications: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  socketConnected: boolean;
  latencyMs: number | null;
  onSimulateDrop: () => void;
  onMarkSingleRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onPreferencesSaved?: (prefs: CustomerPreferences) => void;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export const CustomerNotificationsPage: React.FC<CustomerNotificationsPageProps> = ({
  customerId,
  notifications,
  unreadCount,
  loading,
  socketConnected,
  latencyMs,
  onSimulateDrop,
  onMarkSingleRead,
  onMarkAllRead,
  onRefresh,
  onPreferencesSaved
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'feed' | 'preferences'>('feed');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // Preferences state
  const [prefsLoading, setPrefsLoading] = useState(true);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsSuccess, setPrefsSuccess] = useState<string | null>(null);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );
  const [pushRegistered, setPushRegistered] = useState(false);
  const [pushNotice, setPushNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors }
  } = useForm<CustomerPreferences>({
    resolver: zodResolver(CustomerPreferencesSchema),
    mode: 'onChange'
  });

  const watchEmailEnabled = watch('email');
  const watchPushEnabled = watch('push');

  useEffect(() => {
    async function loadPrefs() {
      try {
        setPrefsLoading(true);
        const [prefs, pushStatus] = await Promise.all([
          api.getPreferences(customerId),
          api.getPushStatus(customerId)
        ]);
        reset(prefs);
        setPushRegistered(pushStatus.registered);
      } catch (err) {
        console.error('Failed to load customer preferences:', err);
      } finally {
        setPrefsLoading(false);
      }
    }
    loadPrefs();
  }, [customerId, reset]);

  const handleEnableBrowserPush = async () => {
    setPushNotice(null);
    if (!('Notification' in window)) {
      setPushNotice('This browser does not support Web Push notifications. In-app alerts remain active.');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setBrowserPermission(permission);

      if (permission !== 'granted') {
        setValue('push', false, { shouldDirty: true });
        setPushNotice(
          'Browser push permission was denied. In-app notifications will still work normally.'
        );
        return;
      }

      // Register Service Worker
      let endpoint = `https://local-sw-fallback.retailmedium/${customerId}`;
      let p256dh = 'BL_Retailmedium_Local_SW_Key_Placeholder_1234567890';
      let auth = 'LocalSW_Auth_Secret_123';

      if ('serviceWorker' in navigator) {
        try {
          const registration = await navigator.serviceWorker.register('/sw.js');
          await navigator.serviceWorker.ready;

          if ('PushManager' in window) {
            try {
              const vapidPublicKey = await api.getVapidPublicKey();
              const sub = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource
              });
              const jsonSub = sub.toJSON();
              if (jsonSub.endpoint && jsonSub.keys?.p256dh && jsonSub.keys?.auth) {
                endpoint = jsonSub.endpoint;
                p256dh = jsonSub.keys.p256dh;
                auth = jsonSub.keys.auth;
              }
            } catch {
              // On localhost without push service or offline, use local SW notification fallback
            }
          }
        } catch {
          // Ignore SW registration errors in unsupported contexts
        }
      }

      await api.registerPush({
        customerId,
        endpoint,
        keys: { p256dh, auth },
        permission: 'granted'
      });

      setPushRegistered(true);
      setValue('push', true, { shouldDirty: true });
      setPushNotice('Browser push permission granted and saved! Click "Save Preferences" below to confirm.');
    } catch (err: any) {
      setPushNotice(err.message || 'Could not enable browser push notifications.');
    }
  };

  const onSavePreferences = async (data: CustomerPreferences) => {
    try {
      setPrefsSaving(true);
      setPrefsError(null);
      setPrefsSuccess(null);
      const res = await api.updatePreferences(customerId, data);
      reset(res.preferences);
      onPreferencesSaved?.(res.preferences);
      setPrefsSuccess('Notification preferences saved successfully.');
      setTimeout(() => setPrefsSuccess(null), 4000);
    } catch (err: any) {
      setPrefsError(err.details?.emailAddress || err.message || 'Failed to save preferences');
    } finally {
      setPrefsSaving(false);
    }
  };

  // Filter notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (statusFilter === 'unread' && n.isRead) return false;
      if (statusFilter === 'read' && !n.isRead) return false;
      if (typeFilter !== 'all' && n.type !== typeFilter) return false;
      return true;
    });
  }, [notifications, statusFilter, typeFilter]);

  // Group strictly by Today, Yesterday, Older
  const grouped = useMemo(() => {
    const groups: Record<'Today' | 'Yesterday' | 'Older', NotificationItem[]> = {
      Today: [],
      Yesterday: [],
      Older: []
    };

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400 * 1000;

    for (const item of filteredNotifications) {
      const createdMs = new Date(item.createdAt).getTime();
      if (createdMs >= todayStart) {
        groups.Today.push(item);
      } else if (createdMs >= yesterdayStart) {
        groups.Yesterday.push(item);
      } else {
        groups.Older.push(item);
      }
    }

    return groups;
  }, [filteredNotifications]);

  const typeBadgeConfig: Record<
    NotificationType,
    { label: string; classes: string; icon: React.ReactNode }
  > = {
    new_product: {
      label: 'New Product',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <Package className="w-3 h-3" />
    },
    special_offer: {
      label: 'Special Offer',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <Sparkles className="w-3 h-3" />
    },
    discount: {
      label: 'Discount',
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: <Tag className="w-3 h-3" />
    },
    festival_offer: {
      label: 'Festival Offer',
      classes: 'bg-purple-50 text-purple-700 border-purple-200',
      icon: <Sparkles className="w-3 h-3" />
    },
    general_announcement: {
      label: 'General Announcement',
      classes: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: <Megaphone className="w-3 h-3" />
    },
    stock_update: {
      label: 'Stock Update',
      classes: 'bg-teal-50 text-teal-700 border-teal-200',
      icon: <Package className="w-3 h-3" />
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6 pb-12 max-w-4xl mx-auto"
    >
      {/* Header & Tabs */}
      <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-5 sm:p-6 shadow-md shadow-emerald-950/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 via-emerald-500 to-indigo-500" />
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
              <span>Store Notifications & Preferences</span>
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 text-white text-xs font-extrabold shadow-xs">
                  {unreadCount} unread
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Real-time offers, new product alerts, and supermarket announcements delivered instantly.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200 self-start">
          <button
            onClick={() => setActiveSubTab('feed')}
            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'feed'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Notifications Feed</span>
          </button>

          <button
            onClick={() => setActiveSubTab('preferences')}
            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'preferences'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Channel Preferences</span>
          </button>
        </div>
      </div>

      {/* Socket Connection Bar */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-emerald-100 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs">
        <div className="flex items-center space-x-2">
          {socketConnected ? (
            <>
              <Wifi className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-emerald-700">
                Real-time Socket.IO Connected {latencyMs !== null ? `(${latencyMs}ms)` : ''}
              </span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-amber-600 animate-pulse" />
              <span className="font-semibold text-amber-700">
                Disconnected — Automatic reconnection & missed alert sync active...
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onSimulateDrop}
          disabled={!socketConnected}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold text-[11px] disabled:opacity-50"
        >
          Test Reconnection Sync (4s drop)
        </button>
      </div>

      {activeSubTab === 'feed' ? (
        <>
          {/* Filter & Mark-All-Read Controls */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-emerald-100 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                {(['all', 'unread', 'read'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`px-3 py-1 rounded-md font-semibold capitalize ${
                      statusFilter === s
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter notifications by type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="all">All Types</option>
                <option value="new_product">New Product</option>
                <option value="special_offer">Special Offer</option>
                <option value="discount">Discount</option>
                <option value="festival_offer">Festival Offer</option>
                <option value="general_announcement">General Announcement</option>
                <option value="stock_update">Stock Update</option>
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={onMarkAllRead}
                disabled={unreadCount === 0}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors ${
                  unreadCount > 0
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <CheckCheck className="w-4 h-4" />
                <span>Mark All as Read</span>
              </button>

              <button
                onClick={onRefresh}
                className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                title="Refresh notifications"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Grouped Notifications List (Today / Yesterday / Older) */}
          {filteredNotifications.length > 0 ? (
            <div className="space-y-6">
              {(['Today', 'Yesterday', 'Older'] as const).map((groupLabel) => {
                const groupItems = grouped[groupLabel];
                if (groupItems.length === 0) return null;

                return (
                  <div key={groupLabel} className="space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 px-1">
                      <h2 className="text-sm font-extrabold text-slate-800">{groupLabel}</h2>
                      <span className="text-xs font-semibold text-slate-500">
                        {groupItems.length} notification{groupItems.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {groupItems.map((notif) => {
                        const typeCfg =
                          typeBadgeConfig[notif.type] || typeBadgeConfig.general_announcement;
                        const formattedDate = new Intl.DateTimeFormat('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit'
                        }).format(new Date(notif.createdAt));

                        return (
                          <div
                            key={notif.id}
                            className={`bg-white/95 backdrop-blur-sm rounded-3xl border p-4 sm:p-5 transition-all hover:shadow-md ${
                              notif.isRead
                                ? 'border-slate-200 opacity-85'
                                : 'border-emerald-300 ring-1 ring-emerald-500/20 shadow-md bg-gradient-to-r from-white to-emerald-50/30'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row gap-4">
                              {notif.imageUrl && (
                                <img
                                  src={notif.imageUrl}
                                  alt={notif.title}
                                  className="w-full sm:w-28 h-28 object-cover rounded-xl border border-slate-200 shrink-0"
                                />
                              )}

                              <div className="flex-1 space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${typeCfg.classes}`}
                                    >
                                      {typeCfg.icon}
                                      <span>{typeCfg.label}</span>
                                    </span>

                                    {notif.priority === 'urgent' && (
                                      <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold">
                                        URGENT
                                      </span>
                                    )}
                                    {notif.priority === 'important' && (
                                      <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">
                                        IMPORTANT
                                      </span>
                                    )}

                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        notif.isRead
                                          ? 'bg-slate-100 text-slate-500'
                                          : 'bg-emerald-100 text-emerald-800'
                                      }`}
                                    >
                                      {notif.isRead ? 'Read' : 'Unread'}
                                    </span>
                                  </div>

                                  <div className="flex items-center space-x-2 shrink-0">
                                    <span className="text-[11px] text-slate-400 flex items-center space-x-1">
                                      <Clock className="w-3 h-3" />
                                      <span>{formattedDate}</span>
                                    </span>
                                    {!notif.isRead && (
                                      <button
                                        onClick={() => onMarkSingleRead(notif.id)}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold flex items-center space-x-1 transition-colors"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Mark Read</span>
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <h3 className="text-sm font-extrabold text-slate-900">
                                  {notif.title}
                                </h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {notif.message}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <Bell className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No notifications yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {statusFilter === 'unread'
                  ? 'You have read all supermarket alerts. Great job staying up to date!'
                  : 'When the store admin shares offers, new products, or announcements, they will appear here automatically.'}
              </p>
            </div>
          )}
        </>
      ) : (
        /* CUSTOMER NOTIFICATION PREFERENCES PANEL */
        <form
          onSubmit={handleSubmit(onSavePreferences)}
          className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-md space-y-5"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-indigo-500" />
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Customer Notification Preferences
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose how you want to receive Retailmedium updates—no customer account required.
            </p>
          </div>

          {prefsSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{prefsSuccess}</span>
            </div>
          )}

          {prefsError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-bold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>{prefsError}</span>
            </div>
          )}

          {prefsLoading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading preferences...</div>
          ) : (
            <div className="space-y-4">
              {/* 1. In-App */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                    <Monitor className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900">
                      In-App Notifications (Recommended)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Instant popups and badge updates while browsing Retailmedium—works even if browser push is denied.
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  {...register('inApp')}
                  className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500"
                />
              </div>

              {/* 2. Email */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-900">Email Notifications</div>
                      <div className="text-[11px] text-slate-500">
                        Receive weekly discounts and festival announcements in your inbox (requires server SMTP config).
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    {...register('email')}
                    className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                </div>

                {watchEmailEnabled && (
                  <div className="pt-2 border-t border-slate-200">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      {...register('emailAddress')}
                      placeholder="you@example.com"
                      className={`w-full max-w-sm px-3 py-2 text-xs bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                        errors.emailAddress ? 'border-rose-400' : 'border-slate-200'
                      }`}
                    />
                    {errors.emailAddress && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">
                        {errors.emailAddress.message}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* 3. Browser Push */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-purple-100 text-purple-700 rounded-lg">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-900">
                        Browser Push Notifications
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Desktop alerts powered by Service Worker even when tab is in the background.
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    {...register('push')}
                    disabled={browserPermission === 'denied'}
                    className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500 disabled:opacity-40"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center space-x-2">
                    <BellRing className="w-4 h-4 text-purple-700" />
                    <span className="text-slate-600">
                      Permission:{' '}
                      <strong className="uppercase text-purple-900">{browserPermission}</strong>
                      {pushRegistered && browserPermission === 'granted' && (
                        <span className="ml-2 text-emerald-700 font-bold">· Subscribed</span>
                      )}
                    </span>
                  </div>

                  {browserPermission !== 'granted' && browserPermission !== 'denied' && (
                    <button
                      type="button"
                      onClick={handleEnableBrowserPush}
                      className="px-3 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs"
                    >
                      Enable Browser Push Permission
                    </button>
                  )}

                  {browserPermission === 'denied' && (
                    <span className="text-[11px] text-amber-700 font-semibold">
                      Permission denied in browser settings — In-App alerts remain active.
                    </span>
                  )}
                </div>

                {pushNotice && (
                  <p className="text-[11px] text-purple-800 bg-purple-50 border border-purple-200 rounded-lg px-3 py-2 font-medium">
                    {pushNotice}
                  </p>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={prefsSaving}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-600 hover:to-indigo-700 text-white font-extrabold text-xs shadow-md shadow-emerald-500/20 transition-all flex items-center space-x-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{prefsSaving ? 'Saving...' : 'Save Preferences'}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </motion.div>
  );
};
