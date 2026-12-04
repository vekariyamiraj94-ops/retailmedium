import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Sparkles,
  Tag,
  Clock,
  Grid,
  Bell,
  Percent,
  Flame,
  Leaf,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import {
  Category,
  Product,
  Offer,
  HomepageSettings,
  CompanyInfoSettings,
  NotificationItem
} from '@supermarket/shared';
import { api, resolveCategoryImageUrl } from '../api/client';
import { ProductCard } from '../components/ProductCard';

interface HomePageProps {
  unreadCount: number;
  homepageSettings?: HomepageSettings | null;
  companyInfo?: CompanyInfoSettings | null;
  notifications?: NotificationItem[];
  catalogVersion?: number;
}

const OFFER_ACCENTS = [
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-500',
  'from-indigo-500 to-violet-600'
];

export const HomePage: React.FC<HomePageProps> = ({
  unreadCount,
  homepageSettings,
  companyInfo,
  notifications = [],
  catalogVersion = 0
}) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [cats, prods, activeOffers] = await Promise.all([
          api.getCategories(),
          api.getProducts({ sort: 'newest' }),
          api.getOffers()
        ]);
        setCategories(cats);
        setProducts(prods);
        setOffers(activeOffers);
      } catch (err) {
        console.error('Homepage load error:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [catalogVersion]);

  const heroBadge =
    homepageSettings?.heroBadge || 'India’s Modern Neighbourhood Supermarket · 18 Fresh Aisles';
  const heroHeading =
    homepageSettings?.heroHeading || 'Fresh Groceries, Everyday Brands & Instant Store Alerts.';
  const heroDescription =
    homepageSettings?.heroDescription ||
    'Explore 18 curated Indian supermarket departments—from Amul Dairy, Fresh Produce, Breakfast & Chocolates to Personal Care & Pet Essentials—with transparent INR (₹) pricing.';
  const heroImageUrl =
    homepageSettings?.heroImageUrl || '/uploads/hero-indian-supermarket.jpg';

  const featuredByIds =
    homepageSettings?.featuredProductIds && homepageSettings.featuredProductIds.length > 0
      ? products.filter((p) => homepageSettings.featuredProductIds.includes(p.id))
      : [];

  const featuredProducts = (
    featuredByIds.length > 0 ? featuredByIds : products.filter((p) => p.isFeatured)
  ).slice(0, 4);

  const specialOffers = products
    .filter((p) => p.discountedPrice !== null && p.discountedPrice < p.price)
    .slice(0, 4);

  const newArrivalsList = products.filter((p) => p.isNewArrival);
  const recentProducts = (newArrivalsList.length >= 4 ? newArrivalsList : products).slice(0, 4);
  const recentNotifications = notifications.slice(0, 3);

  const storeName = companyInfo?.storeName || 'Retailmedium';
  const aboutHighlights = companyInfo?.aboutHighlights || [
    {
      title: '18 Curated Indian Departments',
      description: 'Daily essentials organised cleanly from Dairy & Produce to Baby Care and Pet Care.'
    },
    {
      title: 'Transparent INR Pricing',
      description: 'Clear MRP, selling price, and instant savings in Indian Rupees (₹).'
    }
  ];

  return (
    <div className="space-y-12 pb-14">
      {/* 1. HERO BANNER (Full visible supermarket background image + balanced green overlay) */}
      <section
        className="relative rounded-3xl overflow-hidden shadow-2xl shadow-emerald-950/15 border border-emerald-200/80 min-h-[340px] sm:min-h-[420px] flex items-center"
        style={{
          backgroundImage: `url("${heroImageUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* Crisp actual image element to ensure hero supermarket photo always renders cleanly */}
        <img
          src={heroImageUrl}
          alt="Retailmedium Indian Neighbourhood Supermarket"
          onError={(e) => {
            const img = e.currentTarget as HTMLImageElement;
            if (!img.src.endsWith('/uploads/hero-indian-supermarket.jpg')) {
              img.src = '/uploads/hero-indian-supermarket.jpg';
            }
          }}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Subtle balanced gradient: darker on the left behind text, transparent on right so shelves shine */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(2, 44, 34, 0.80) 0%, rgba(6, 78, 59, 0.44) 52%, rgba(6, 78, 59, 0.10) 100%)'
          }}
        />

        <div className="relative z-10 px-6 py-10 sm:px-12 sm:py-14 max-w-2xl space-y-5 text-white">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-950/55 backdrop-blur-md text-xs font-bold border border-white/30 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{heroBadge}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
            {heroHeading}
          </h1>

          <p className="text-sm sm:text-base text-white/95 max-w-xl leading-relaxed drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)] bg-emerald-950/25 rounded-2xl p-3.5 backdrop-blur-[2px] border border-white/10">
            {heroDescription}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/products"
              className="px-6 py-3 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 font-extrabold text-xs shadow-lg hover:-translate-y-0.5 transition-all flex items-center space-x-2"
            >
              <span>Browse All Products</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/categories"
              className="px-6 py-3 rounded-xl bg-emerald-700/90 hover:bg-emerald-700 text-white border border-white/35 font-bold text-xs backdrop-blur-xs shadow-lg hover:-translate-y-0.5 transition-all"
            >
              Explore {categories.length || 18} Categories
            </Link>

            <Link
              to="/notifications"
              className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shadow-lg hover:-translate-y-0.5 transition-all flex items-center space-x-2"
            >
              <Bell className="w-4 h-4" />
              <span>Store Notifications {unreadCount > 0 ? `(${unreadCount} New)` : ''}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Promotional Highlight Strip */}
      {homepageSettings?.promoBannerEnabled !== false && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.35 }}
          className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-200/80 p-5 sm:p-6 shadow-md shadow-emerald-950/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 via-rose-500 to-emerald-500" />
          <div className="flex items-start space-x-3.5">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 text-white shrink-0 shadow-md shadow-rose-500/20">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold text-rose-600 uppercase tracking-wider">
                Supermarket Highlight
              </div>
              <h2 className="font-extrabold text-base text-slate-900">
                {homepageSettings?.promoBannerTitle ||
                  'Monthly Pantry & Snacks Super Saver — Extra 10–14% OFF'}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {homepageSettings?.promoBannerSubtitle ||
                  'Stock up on Aashirvaad Atta, India Gate Basmati, Maggi, Dairy Milk & Surf Excel.'}
              </p>
            </div>
          </div>
          <Link
            to="/products?offers=true"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-600 hover:to-cyan-700 text-white font-extrabold text-xs shadow-md shadow-emerald-500/20 whitespace-nowrap transition-all"
          >
            Grab Offers Now
          </Link>
        </motion.section>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 bg-white rounded-3xl border border-emerald-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* 2. POPULAR CATEGORIES — All 18 categories in exact order with Screenshot 1 tile style */}
          <section className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100/90 p-6 sm:p-8 shadow-md shadow-emerald-950/5 space-y-6">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-cyan-500 to-indigo-500" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm">
                  <Grid className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Popular Categories</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Shop across all {categories.length} supermarket departments with authentic product packaging
                  </p>
                </div>
              </div>
              <Link
                to="/categories"
                className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-xs font-extrabold text-emerald-700 flex items-center space-x-1 transition-colors"
              >
                <span>View all {categories.length} categories</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-9 gap-3.5">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/products?category=${cat.id}`}
                  className="group flex flex-col items-center text-center space-y-2 p-2 rounded-2xl hover:bg-gradient-to-b hover:from-emerald-50/70 hover:to-cyan-50/60 transition-all hover:-translate-y-0.5"
                >
                  <div className="w-full aspect-square rounded-2xl bg-gradient-to-br from-[#F4F8FC] to-[#EEF5FF] border border-slate-100 p-2 flex items-center justify-center overflow-hidden shadow-2xs group-hover:shadow-md group-hover:border-emerald-300 transition-all">
                    <img
                      src={resolveCategoryImageUrl(cat.imageUrl)}
                      alt={cat.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>
                  <div className="font-bold text-[11px] sm:text-xs text-slate-800 group-hover:text-emerald-700 leading-tight line-clamp-2">
                    {cat.name}
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* 3. FEATURED PRODUCTS */}
          {featuredProducts.length > 0 && (
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white flex items-center justify-center shadow-sm">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">Featured Products</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Top neighbourhood picks selected for quality and freshness
                    </p>
                  </div>
                </div>
                <Link
                  to="/products"
                  className="px-3.5 py-2 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-50 text-xs font-extrabold text-emerald-700 flex items-center space-x-1 transition-colors"
                >
                  <span>View catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {featuredProducts.map((prod) => (
                  <ProductCard key={prod.id} product={prod} />
                ))}
              </div>
            </section>
          )}

          {/* 4. SPECIAL OFFERS */}
          {(offers.length > 0 || specialOffers.length > 0) && (
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm">
                    <Tag className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">Special Offers</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Live store promotions and marked-down INR prices across daily essentials
                    </p>
                  </div>
                </div>
                <Link
                  to="/products?offers=true"
                  className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-xs font-extrabold text-rose-700 flex items-center space-x-1 transition-colors"
                >
                  <span>Shop all deals</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {offers.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {offers.slice(0, 3).map((offer, idx) => (
                    <Link
                      key={offer.id}
                      to="/products?offers=true"
                      className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-5 hover:border-rose-300 hover:shadow-lg hover:-translate-y-1 transition-all space-y-2.5 shadow-sm"
                    >
                      <div
                        className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${
                          OFFER_ACCENTS[idx % OFFER_ACCENTS.length]
                        }`}
                      />
                      <div className="flex items-center justify-between pt-1">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r ${
                            OFFER_ACCENTS[idx % OFFER_ACCENTS.length]
                          } text-white text-[11px] font-extrabold shadow-xs`}
                        >
                          <Percent className="w-3 h-3" />
                          <span>{offer.discountPercentage}% OFF</span>
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          Valid till {offer.expiryDate}
                        </span>
                      </div>
                      <h3 className="font-extrabold text-sm text-slate-900">{offer.title}</h3>
                      <p className="text-xs text-slate-500 line-clamp-2">{offer.description}</p>
                      <div className="text-[11px] font-extrabold text-emerald-700 pt-1">
                        Applies to {offer.productIds.length} product(s) →
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {specialOffers.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {specialOffers.map((prod) => (
                    <ProductCard key={prod.id} product={prod} />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 5. NEW ARRIVALS */}
          {recentProducts.length > 0 && (
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-sm">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">New Arrivals</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Freshly stocked groceries and newly launched products in store
                    </p>
                  </div>
                </div>
                <Link
                  to="/products?newArrivals=true"
                  className="px-3.5 py-2 rounded-xl bg-white border border-indigo-200 hover:bg-indigo-50 text-xs font-extrabold text-indigo-700 flex items-center space-x-1 transition-colors"
                >
                  <span>See all new arrivals</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {recentProducts.map((prod) => (
                  <ProductCard key={prod.id} product={prod} />
                ))}
              </div>
            </section>
          )}

          {/* 6. STORE NOTIFICATIONS */}
          <section className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 sm:p-8 shadow-md shadow-emerald-950/5 space-y-5">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 via-emerald-500 to-indigo-500" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-sm">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
                    <span>Store Notifications</span>
                    {unreadCount > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 text-white text-[11px] font-extrabold shadow-xs">
                        {unreadCount} New
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real-time store deals, restock announcements, and festival alerts
                  </p>
                </div>
              </div>
              <Link
                to="/notifications"
                className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-extrabold text-amber-800 flex items-center space-x-1 transition-colors"
              >
                <span>Open Notifications Centre</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentNotifications.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {recentNotifications.map((notif) => (
                  <Link
                    key={notif.id}
                    to="/notifications"
                    className={`p-4 rounded-2xl border transition-all hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between space-y-2 ${
                      notif.isRead
                        ? 'bg-slate-50/70 border-slate-200'
                        : 'bg-gradient-to-br from-emerald-50/80 to-cyan-50/60 border-emerald-200'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700 text-[10px] font-extrabold uppercase">
                          {notif.type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {new Date(notif.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short'
                          })}
                        </span>
                      </div>
                      <h3 className="font-extrabold text-xs text-slate-900 line-clamp-1">
                        {notif.title}
                      </h3>
                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>
                    </div>
                    <div className="text-[11px] font-bold text-emerald-700 flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{notif.isRead ? 'Read' : 'Unread · View Alert'}</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-50/70 to-cyan-50/60 border border-emerald-100 text-xs text-slate-600 flex items-center justify-between">
                <span>Live Socket.IO store notifications are active on this browser.</span>
                <Link to="/notifications" className="font-bold text-emerald-700 hover:underline">
                  Manage Preferences →
                </Link>
              </div>
            )}
          </section>

          {/* 7. ABOUT US & 8. CONTACT US */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 7. About Us */}
            <section className="lg:col-span-7 relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 sm:p-8 shadow-md shadow-emerald-950/5 flex flex-col justify-between space-y-5">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />
              <div className="space-y-3">
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold">
                  <Leaf className="w-3.5 h-3.5" />
                  <span>About {storeName}</span>
                </span>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {companyInfo?.aboutHeading ||
                    'Bringing Farm-Fresh Quality & Trusted Indian Brands Closer to Home'}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {companyInfo?.aboutSummary ||
                    'Retailmedium is a modern neighbourhood supermarket serving Indian families across 18 well-organised departments with transparent INR pricing.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {aboutHighlights.slice(0, 2).map((h, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/70 to-cyan-50/50 border border-emerald-100 space-y-1"
                  >
                    <div className="font-extrabold text-xs text-slate-900 flex items-center space-x-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{h.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{h.description}</p>
                  </div>
                ))}
              </div>

              <div>
                <Link
                  to="/about"
                  className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-emerald-700 hover:text-emerald-800"
                >
                  <span>Read more about {storeName}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </section>

            {/* 8. Contact Us */}
            <section className="lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-indigo-700 text-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-emerald-950/15 flex flex-col justify-between space-y-5">
              <div className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full bg-white/15 blur-2xl" />
              <div className="space-y-3 relative z-10">
                <span className="inline-block px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/25 text-[11px] font-extrabold">
                  Contact Us
                </span>
                <h2 className="text-xl font-extrabold">Visit or Reach Our Store Desk</h2>
                <div className="space-y-3 text-xs text-emerald-50 pt-1">
                  <div className="flex items-start space-x-2.5">
                    <MapPin className="w-4 h-4 text-emerald-200 mt-0.5 shrink-0" />
                    <span>
                      {companyInfo?.address || '42 MG Road, Indiranagar Market Square'},{' '}
                      {companyInfo?.city || 'Bengaluru, Karnataka 560038'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Phone className="w-4 h-4 text-cyan-200 shrink-0" />
                    <span>{companyInfo?.phone || '+91 80 4123 7890'}</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Mail className="w-4 h-4 text-indigo-200 shrink-0" />
                    <span>{companyInfo?.email || 'support@retailmedium.in'}</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Clock className="w-4 h-4 text-amber-200 shrink-0" />
                    <span>{companyInfo?.openingHours || 'Monday – Sunday: 7:00 AM – 10:30 PM'}</span>
                  </div>
                </div>
              </div>

              <div className="relative z-10">
                <Link
                  to="/contact"
                  className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 text-xs font-extrabold shadow-md transition-all"
                >
                  <span>View Store Locations & Support</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
