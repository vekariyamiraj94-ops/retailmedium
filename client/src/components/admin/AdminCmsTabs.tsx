import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  Save,
  LayoutTemplate,
  Info,
  Phone,
  Settings,
  UserCog,
  Plus,
  Trash2,
  CheckCircle2,
  Radio,
  Eye,
  EyeOff,
  ShieldCheck,
  Lock,
  Sparkles
} from 'lucide-react';
import {
  AdminUser,
  AdminProfileUpdateInput,
  AdminProfileUpdateSchema,
  Category,
  Product,
  HomepageSettings,
  HomepageSettingsSchema,
  CompanyInfoSettings,
  CompanyInfoSettingsSchema
} from '@supermarket/shared';
import { api, setStoredAdminToken } from '../../api/client';
import { ImageUploadField } from '../ImageUploadField';

/* ==========================================
   1. HOMEPAGE MANAGEMENT CMS
========================================== */
export const AdminHomepageTab: React.FC<{
  categories: Category[];
  products: Product[];
  onCmsUpdated: () => Promise<void>;
  onNotice: (t: 'success' | 'error', m: string) => void;
}> = ({ categories, products, onCmsUpdated, onNotice }) => {
  const [saving, setSaving] = useState(false);

  const form = useForm<HomepageSettings>({
    resolver: zodResolver(HomepageSettingsSchema),
    defaultValues: {
      heroBadge: '',
      heroHeading: '',
      heroDescription: '',
      heroImageUrl: '/uploads/hero-indian-supermarket.jpg',
      announcementEnabled: true,
      announcementText: '',
      promoBannerEnabled: true,
      promoBannerTitle: '',
      promoBannerSubtitle: '',
      featuredProductIds: [],
      popularCategoryIds: []
    }
  });

  useEffect(() => {
    api.getHomepageSettings().then((s) => form.reset(s)).catch(console.error);
  }, [form]);

  const toggleArr = (field: 'featuredProductIds' | 'popularCategoryIds', id: string) => {
    const cur = form.getValues(field) || [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    form.setValue(field, next, { shouldValidate: true });
  };

  const onSave = async (data: HomepageSettings) => {
    try {
      setSaving(true);
      await api.updateHomepageSettings(data);
      await onCmsUpdated();
      onNotice('success', 'Homepage hero, banners & curated shelves updated!');
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to save homepage CMS');
    } finally {
      setSaving(false);
    }
  };

  const featuredIds = form.watch('featuredProductIds') || [];
  const popularCatIds = form.watch('popularCategoryIds') || [];

  return (
    <form onSubmit={form.handleSubmit(onSave)} className="space-y-6" noValidate>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
            <LayoutTemplate className="w-5 h-5 text-emerald-600" />
            <span>Homepage Management</span>
          </h1>
          <p className="text-xs text-slate-500">
            Customize hero banner text, background photo, announcement bar, promo banner, and curated sections.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center space-x-2 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Homepage Settings'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="font-extrabold text-sm text-slate-900">Hero Section & Image</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Welcome Badge *</label>
            <input
              {...form.register('heroBadge')}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Hero Heading *</label>
            <input
              {...form.register('heroHeading')}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Hero Description *</label>
          <textarea
            rows={2}
            {...form.register('heroDescription')}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
        </div>

        <ImageUploadField
          label="Hero Background Image *"
          value={form.watch('heroImageUrl')}
          onChange={(url) => form.setValue('heroImageUrl', url, { shouldValidate: true })}
          error={form.formState.errors.heroImageUrl?.message}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="font-extrabold text-sm text-slate-900">Announcements & Promo Banner</h2>
        <div className="space-y-3">
          <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" {...form.register('announcementEnabled')} className="w-4 h-4 text-emerald-600 rounded" />
            <span>Show Top Store Announcement Bar</span>
          </label>
          <input
            {...form.register('announcementText')}
            placeholder="Announcement message shown across top navigation..."
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" {...form.register('promoBannerEnabled')} className="w-4 h-4 text-emerald-600 rounded" />
            <span>Show Homepage Promotional Strip</span>
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              {...form.register('promoBannerTitle')}
              placeholder="Promo Banner Title"
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
            <input
              {...form.register('promoBannerSubtitle')}
              placeholder="Promo Banner Subtitle"
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-sm text-slate-900">
                Popular Categories on Home ({popularCatIds.length} of {categories.length} selected)
              </h2>
              <p className="text-[11px] text-slate-400">
                Complete list of all {categories.length} supermarket departments — check items to showcase on Homepage.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {categories.map((c) => (
              <label
                key={c.id}
                className={`flex items-center space-x-2.5 text-xs p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  popularCatIds.includes(c.id)
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-semibold'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={popularCatIds.includes(c.id)}
                  onChange={() => toggleArr('popularCategoryIds', c.id)}
                  className="w-4 h-4 text-emerald-600 rounded shrink-0"
                />
                <span className="truncate">
                  {c.displayOrder}. {c.icon} {c.name}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h2 className="font-extrabold text-sm text-slate-900">
              Curated Featured Products ({featuredIds.length} of {products.length} selected)
            </h2>
            <p className="text-[11px] text-slate-400">
              Complete product catalog — select featured items to highlight on the customer storefront.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {products.map((p) => (
              <label
                key={p.id}
                className={`flex items-center space-x-2.5 text-xs p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  featuredIds.includes(p.id)
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-semibold'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={featuredIds.includes(p.id)}
                  onChange={() => toggleArr('featuredProductIds', p.id)}
                  className="w-4 h-4 text-emerald-600 rounded shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate">{p.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {p.categoryName} · ₹{p.discountedPrice ?? p.price}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
};

/* ==========================================
   2. ABOUT US & CONTACT MANAGEMENT CMS
========================================== */
export const AdminCompanyCmsTab: React.FC<{
  mode: 'about' | 'contact';
  onCmsUpdated: () => Promise<void>;
  onNotice: (t: 'success' | 'error', m: string) => void;
}> = ({ mode, onCmsUpdated, onNotice }) => {
  const [saving, setSaving] = useState(false);

  const form = useForm<CompanyInfoSettings>({
    resolver: zodResolver(CompanyInfoSettingsSchema),
    defaultValues: {
      storeName: 'Retailmedium',
      tagline: '',
      aboutHeading: '',
      aboutSummary: '',
      aboutMission: '',
      aboutHighlights: [{ title: 'Fresh Daily Produce', description: 'Delivered fresh every morning.' }],
      address: '',
      city: '',
      phone: '',
      email: 'support@retailmedium.in',
      openingHours: '',
      branches: [],
      socialLinks: { instagram: '', facebook: '', whatsapp: '' }
    }
  });

  useEffect(() => {
    api.getCompanyInfo().then((info) => form.reset(info)).catch(console.error);
  }, [form]);

  const onSave = async (data: CompanyInfoSettings) => {
    try {
      setSaving(true);
      await api.updateCompanyInfo(data);
      await onCmsUpdated();
      onNotice(
        'success',
        mode === 'about'
          ? 'About Us page content saved cleanly!'
          : 'Contact Information & Branches saved cleanly!'
      );
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to save company settings');
    } finally {
      setSaving(false);
    }
  };

  const branches = form.watch('branches') || [];
  const highlights = form.watch('aboutHighlights') || [];

  return (
    <form onSubmit={form.handleSubmit(onSave)} className="space-y-6" noValidate>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
            {mode === 'about' ? (
              <Info className="w-5 h-5 text-emerald-600" />
            ) : (
              <Phone className="w-5 h-5 text-emerald-600" />
            )}
            <span>{mode === 'about' ? 'About Us Management' : 'Contact Information Management'}</span>
          </h1>
          <p className="text-xs text-slate-500">
            Changes save directly to MongoDB and update the public {mode === 'about' ? 'About Us' : 'Contact Us & Footer'} views.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center space-x-2 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {mode === 'about' ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Store Name *</label>
              <input {...form.register('storeName')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tagline *</label>
              <input {...form.register('tagline')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">About Us Heading *</label>
            <input {...form.register('aboutHeading')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">About Us Story / Summary *</label>
            <textarea rows={3} {...form.register('aboutSummary')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Store Mission Statement *</label>
            <textarea rows={2} {...form.register('aboutMission')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">Value Highlights ({highlights.length})</span>
              <button
                type="button"
                onClick={() =>
                  form.setValue('aboutHighlights', [
                    ...highlights,
                    { title: 'Quality Guarantee', description: 'Authentic branded products.' }
                  ])
                }
                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Highlight</span>
              </button>
            </div>
            {highlights.map((h, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  value={h.title}
                  onChange={(e) => {
                    const next = [...highlights];
                    next[idx] = { ...next[idx], title: e.target.value };
                    form.setValue('aboutHighlights', next);
                  }}
                  placeholder="Title"
                  className="col-span-4 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
                <input
                  value={h.description}
                  onChange={(e) => {
                    const next = [...highlights];
                    next[idx] = { ...next[idx], description: e.target.value };
                    form.setValue('aboutHighlights', next);
                  }}
                  placeholder="Description"
                  className="col-span-7 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
                <button
                  type="button"
                  disabled={highlights.length <= 1}
                  onClick={() =>
                    form.setValue(
                      'aboutHighlights',
                      highlights.filter((_, i) => i !== idx)
                    )
                  }
                  className="col-span-1 p-1.5 text-rose-600 disabled:opacity-40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="font-extrabold text-sm text-slate-900">Primary Store Contact</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Address *</label>
                <input {...form.register('address')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">City & Pincode *</label>
                <input {...form.register('city')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer Support Phone *</label>
                <input {...form.register('phone')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Support Email *</label>
                <input {...form.register('email')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Opening Hours *</label>
                <input {...form.register('openingHours')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Desk</label>
                <input {...form.register('socialLinks.whatsapp')} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm text-slate-900">Neighbourhood Branches ({branches.length})</h2>
              <button
                type="button"
                onClick={() =>
                  form.setValue('branches', [
                    ...branches,
                    { name: 'Retailmedium New Branch', address: 'Main Road', hours: '7 AM - 10 PM' }
                  ])
                }
                className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Branch</span>
              </button>
            </div>
            {branches.map((b, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  value={b.name}
                  onChange={(e) => {
                    const next = [...branches];
                    next[idx] = { ...next[idx], name: e.target.value };
                    form.setValue('branches', next);
                  }}
                  placeholder="Branch Name"
                  className="col-span-4 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
                <input
                  value={b.address}
                  onChange={(e) => {
                    const next = [...branches];
                    next[idx] = { ...next[idx], address: e.target.value };
                    form.setValue('branches', next);
                  }}
                  placeholder="Branch Address"
                  className="col-span-4 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
                <input
                  value={b.hours}
                  onChange={(e) => {
                    const next = [...branches];
                    next[idx] = { ...next[idx], hours: e.target.value };
                    form.setValue('branches', next);
                  }}
                  placeholder="Hours"
                  className="col-span-3 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
                <button
                  type="button"
                  onClick={() =>
                    form.setValue(
                      'branches',
                      branches.filter((_, i) => i !== idx)
                    )
                  }
                  className="col-span-1 p-1.5 text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </form>
  );
};

/* ==========================================
   3. NOTIFICATION SETTINGS & PROFILE
========================================== */
export const AdminNotificationSettingsTab: React.FC<{
  connectedBrowsers: number;
  connectedCustomers: number;
}> = ({ connectedBrowsers, connectedCustomers }) => (
  <div className="space-y-5 max-w-4xl">
    <div>
      <h1 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
        <Settings className="w-5 h-5 text-emerald-600" />
        <span>Notification Preferences & Channel Engine</span>
      </h1>
      <p className="text-xs text-slate-500">
        Inspect live Socket.IO real-time hub status, Email SMTP fallback, and Web Push VAPID delivery readiness.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
        <div className="flex items-center space-x-2 text-emerald-700 font-bold text-xs">
          <Radio className="w-4 h-4" />
          <span>Socket.IO Real-Time Hub</span>
        </div>
        <div className="text-2xl font-extrabold text-slate-900">{connectedBrowsers}</div>
        <p className="text-[11px] text-slate-500">
          Connected customer browsers across {connectedCustomers} active shopper session(s)
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
        <div className="flex items-center space-x-2 text-blue-700 font-bold text-xs">
          <CheckCircle2 className="w-4 h-4" />
          <span>Email Dispatch (Nodemailer)</span>
        </div>
        <div className="text-sm font-extrabold text-slate-900">Active / Subscriber Opt-In</div>
        <p className="text-[11px] text-slate-500">
          Respects each customer’s persisted MongoDB preference & verified email address
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2">
        <div className="flex items-center space-x-2 text-violet-700 font-bold text-xs">
          <CheckCircle2 className="w-4 h-4" />
          <span>Browser Web Push (VAPID)</span>
        </div>
        <div className="text-sm font-extrabold text-slate-900">Service Worker `/sw.js` Ready</div>
        <p className="text-[11px] text-slate-500">
          Fans out natively to browsers with granted Notification permissions
        </p>
      </div>
    </div>
  </div>
);

export const AdminProfileTab: React.FC<{
  admin: AdminUser;
  onAdminUpdated: (admin: AdminUser) => void;
  onNotice: (t: 'success' | 'error', m: string) => void;
}> = ({ admin, onAdminUpdated, onNotice }) => {
  const [saving, setSaving] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const form = useForm<AdminProfileUpdateInput>({
    resolver: zodResolver(AdminProfileUpdateSchema),
    defaultValues: {
      name: admin.name,
      username: admin.username,
      email: admin.email,
      avatarUrl: admin.avatarUrl || '',
      currentPassword: '',
      newPassword: ''
    }
  });

  const avatarUrl = form.watch('avatarUrl');

  const onSave = async (data: AdminProfileUpdateInput) => {
    try {
      setSaving(true);
      const res = await api.updateAdminProfile(data);
      const wasPersistent = !!localStorage.getItem('retailmedium_admin_token');
      setStoredAdminToken(res.token, wasPersistent);
      onAdminUpdated(res.admin);
      form.setValue('currentPassword', '');
      form.setValue('newPassword', '');
      onNotice('success', 'Admin profile updated & session token refreshed.');
    } catch (err: any) {
      onNotice('error', err.details?.currentPassword || err.message || 'Profile update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      onSubmit={form.handleSubmit(onSave)}
      className="space-y-6 max-w-3xl"
      noValidate
    >
      <div className="flex items-center space-x-3">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
          <UserCog className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center space-x-2">
            <span>Admin Profile &amp; Security</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your administrator identity, profile image, and account password.
          </p>
        </div>
      </div>

      {/* Profile Header Summary Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.3 }}
        className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100/80 shadow-lg shadow-emerald-950/5"
      >
        {/* Colorful animated banner */}
        <div className="relative h-24 bg-gradient-to-r from-emerald-500 via-teal-500 via-50% to-indigo-600 overflow-hidden">
          <motion.div
            animate={{ x: [0, 30, 0], y: [0, -10, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/15 blur-xl pointer-events-none"
          />
          <motion.div
            animate={{ x: [0, -25, 0], y: [0, 12, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-12 -bottom-10 w-36 h-36 rounded-full bg-cyan-300/20 blur-xl pointer-events-none"
          />
          <div className="absolute right-4 top-3 inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-[10px] font-bold">
            <Sparkles className="w-3 h-3" />
            <span>Active Session</span>
          </div>
        </div>

        <div className="px-6 pb-6 -mt-9 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <motion.div
              whileHover={{ scale: 1.05, rotate: -2 }}
              className="w-20 h-20 rounded-2xl p-1 bg-gradient-to-br from-emerald-400 via-cyan-400 to-indigo-500 shadow-lg shadow-indigo-500/20 shrink-0"
            >
              <div className="w-full h-full rounded-[14px] bg-white overflow-hidden flex items-center justify-center">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={admin.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xl font-extrabold bg-gradient-to-br from-emerald-600 to-indigo-600 bg-clip-text text-transparent">
                    {admin.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
            </motion.div>
            <div className="pb-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900">{admin.name}</h2>
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[10px] font-extrabold shadow-xs">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Administrator</span>
                </span>
              </div>
              <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">
                  @{admin.username}
                </span>
                <span className="text-slate-400">·</span>
                <span className="px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700 font-semibold border border-cyan-100">
                  {admin.email}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Profile Information Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.3 }}
        className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100/80 p-6 shadow-md shadow-emerald-950/5 space-y-5"
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />
        <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3 flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500" />
          <span>Admin Profile Information</span>
        </h3>

        <ImageUploadField
          label="Profile Image"
          value={avatarUrl || ''}
          onChange={(url) => form.setValue('avatarUrl', url, { shouldValidate: true })}
          error={form.formState.errors.avatarUrl?.message}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Name *</label>
            <input
              {...form.register('name')}
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            />
            {form.formState.errors.name && (
              <p className="text-[11px] text-rose-600 mt-1">{form.formState.errors.name.message}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Username *</label>
            <input
              {...form.register('username')}
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all"
            />
            {form.formState.errors.username && (
              <p className="text-[11px] text-rose-600 mt-1">{form.formState.errors.username.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Email *</label>
          <input
            type="email"
            {...form.register('email')}
            className="w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
          />
          {form.formState.errors.email && (
            <p className="text-[11px] text-rose-600 mt-1">{form.formState.errors.email.message}</p>
          )}
        </div>
      </motion.div>

      {/* Change Password Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.3 }}
        className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-indigo-100/80 p-6 shadow-md shadow-indigo-950/5 space-y-4"
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Change Password</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Leave blank if you do not want to change your current password.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Current Password</label>
            <div className="relative">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                {...form.register('currentPassword')}
                placeholder="Enter current password"
                className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((p) => !p)}
                aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-indigo-600 transition-colors"
              >
                {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              New Password (min 6 chars)
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                {...form.register('newPassword')}
                placeholder="Enter new password"
                className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((p) => !p)}
                aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-fuchsia-600 transition-colors"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {form.formState.errors.newPassword && (
          <p className="text-[11px] text-rose-600 font-medium">
            {form.formState.errors.newPassword.message}
          </p>
        )}

        <div className="pt-2 flex justify-end">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-600 hover:via-teal-600 hover:to-indigo-700 disabled:opacity-60 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 flex items-center space-x-2 cursor-pointer transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Updating Profile...' : 'Update Profile'}</span>
          </motion.button>
        </div>
      </motion.div>
    </motion.form>
  );
};
