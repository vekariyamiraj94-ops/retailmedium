import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Shield,
  Menu,
  X,
  Home,
  ShoppingBag,
  Grid,
  Info,
  Phone,
  Store,
  ShoppingCart
} from 'lucide-react';
import { useCart } from '../context/CartContext';

interface CustomerHeaderProps {
  unreadCount: number;
  isAdminLoggedIn: boolean;
  storeName?: string;
  tagline?: string;
  announcementEnabled?: boolean;
  announcementText?: string;
}

export const CustomerHeader: React.FC<CustomerHeaderProps> = ({
  unreadCount,
  isAdminLoggedIn,
  storeName = 'Retailmedium',
  tagline = 'Neighbourhood Supermarket',
  announcementEnabled = false,
  announcementText = ''
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { totalItems } = useCart();

  const navItems: {
    to: string;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    end?: boolean;
  }[] = [
    { to: '/', label: 'Home', icon: <Home className="w-4 h-4" />, end: true },
    { to: '/products', label: 'Products', icon: <ShoppingBag className="w-4 h-4" /> },
    { to: '/categories', label: 'Categories', icon: <Grid className="w-4 h-4" /> },
    {
      to: '/notifications',
      label: 'Notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: unreadCount
    },
    { to: '/about', label: 'About Us', icon: <Info className="w-4 h-4" /> },
    { to: '/contact', label: 'Contact Us', icon: <Phone className="w-4 h-4" /> }
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-emerald-100/80 shadow-lg shadow-emerald-950/5">
      {/* Optional Admin-Controlled Announcement Bar */}
      {announcementEnabled && announcementText && (
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 text-white text-[11px] sm:text-xs font-bold py-1.5 px-4 text-center">
          <span className="inline-block max-w-5xl truncate">{announcementText}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Supermarket Name */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center space-x-2.5 text-left focus:outline-none group"
          >
            <motion.div
              whileHover={{ scale: 1.06, rotate: -3 }}
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 transition-all flex items-center justify-center text-white shadow-md shadow-emerald-500/25"
            >
              <Store className="w-5 h-5" />
            </motion.div>
            <div>
              <div className="font-extrabold text-slate-900 text-lg tracking-tight leading-none group-hover:text-emerald-700 transition-colors">
                {storeName}
              </div>
              <div className="text-[11px] font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mt-0.5 line-clamp-1">
                {tagline}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/20 -translate-y-0.5'
                      : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/80 hover:-translate-y-0.5 border border-transparent'
                  }`
                }
              >
                {item.icon}
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="ml-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs animate-pulse-subtle">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Controls: Cart + Strictly Protected Admin Link */}
          <div className="flex items-center space-x-2">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/cart"
                className="relative flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 text-emerald-800 border border-emerald-200/90 text-xs font-extrabold transition-all shadow-xs"
                aria-label="Shopping Cart"
              >
                <ShoppingCart className="w-4 h-4 text-emerald-600" />
                <span className="hidden sm:inline">Cart</span>
                <span className="min-w-[20px] h-[20px] px-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                  {totalItems > 99 ? '99+' : totalItems}
                </span>
              </Link>
            </motion.div>

            <Link
              to="/notifications"
              className="lg:hidden relative p-2 rounded-xl text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to={isAdminLoggedIn ? '/admin' : '/admin/login'}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 hover:from-slate-800 hover:to-indigo-900 text-white text-xs font-bold shadow-md shadow-slate-900/15 transition-all"
              >
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isAdminLoggedIn ? 'Admin Dashboard' : 'Admin Login'}</span>
              </Link>
            </motion.div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden py-3 border-t border-emerald-100 space-y-1 overflow-hidden"
            >
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                    }`
                  }
                >
                  <div className="flex items-center space-x-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};
