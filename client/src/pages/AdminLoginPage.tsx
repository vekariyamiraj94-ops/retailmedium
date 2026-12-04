import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  Lock,
  User,
  AlertCircle,
  ArrowLeft,
  LogIn,
  Eye,
  EyeOff,
  Store
} from 'lucide-react';
import { AdminLoginInput, AdminLoginSchema, AuthResponse } from '@supermarket/shared';
import { api, setStoredAdminToken } from '../api/client';

interface AdminLoginPageProps {
  onLoginSuccess: (auth: AuthResponse) => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onLoginSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<AdminLoginInput>({
    resolver: zodResolver(AdminLoginSchema),
    defaultValues: {
      identifier: '',
      password: '',
      rememberMe: false
    }
  });

  const onSubmit = async (data: AdminLoginInput) => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const res = await api.adminLogin(data);
      setStoredAdminToken(res.token, !!data.rememberMe);
      onLoginSuccess(res);
    } catch (err: any) {
      setErrorMessage(
        err.details?.identifier || err.details?.password || err.message || 'Invalid username/email or password'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F1FBF4] via-[#FBFDF7] to-[#FFF6EC] relative flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Soft Light Pastel Ambient Orbs (Mint, Lime, Warm Peach — zero blue) */}
      <motion.div
        animate={{ x: [0, 20, 0], y: [0, -14, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-200/45 blur-3xl"
      />
      <motion.div
        animate={{ x: [0, -18, 0], y: [0, 18, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-1/4 -right-24 w-80 h-80 rounded-full bg-lime-200/40 blur-3xl"
      />
      <motion.div
        animate={{ x: [0, 14, 0], y: [0, 12, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-28 left-1/3 w-96 h-96 rounded-full bg-amber-200/35 blur-3xl"
      />

      {/* Simple & Light Centered Card */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl shadow-xl shadow-emerald-950/5 border border-emerald-100 overflow-hidden"
      >
        {/* Soft Pastel Header Strip */}
        <div className="relative bg-gradient-to-r from-emerald-100/90 via-[#E7F9EC] to-amber-50/90 px-7 pt-6 pb-6 border-b border-emerald-100">
          <Link
            to="/"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/85 hover:bg-white text-emerald-800 text-xs font-bold border border-emerald-200/80 shadow-2xs transition-all mb-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </Link>

          <div className="flex items-center space-x-3.5">
            <motion.div
              whileHover={{ scale: 1.05, rotate: -3 }}
              className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0"
            >
              <Store className="w-6 h-6" />
            </motion.div>
            <div>
              <h1 className="font-extrabold text-xl text-slate-900 tracking-tight leading-none">
                Retailmedium Admin
              </h1>
              <p className="text-xs font-semibold text-emerald-700 mt-1">
                Sign in to your dashboard
              </p>
            </div>
          </div>
        </div>

        {/* Clean Minimal Form */}
        <div className="p-7 sm:p-8 space-y-5">
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-semibold flex items-center space-x-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-identifier"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Username or Email
              </label>
              <div className="relative group">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
                <input
                  id="admin-identifier"
                  type="text"
                  autoComplete="username"
                  {...register('identifier')}
                  placeholder="admin@retailmedium.com or admin"
                  className={`w-full pl-10 pr-4 py-3 text-xs bg-emerald-50/35 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 transition-all ${
                    errors.identifier ? 'border-rose-400' : 'border-emerald-200/80'
                  }`}
                />
              </div>
              {errors.identifier && (
                <p className="text-[11px] text-rose-600 mt-1 font-medium">
                  {errors.identifier.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative group">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password')}
                  placeholder="Enter password"
                  className={`w-full pl-10 pr-11 py-3 text-xs bg-emerald-50/35 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 transition-all ${
                    errors.password ? 'border-rose-400' : 'border-emerald-200/80'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-700 p-1 rounded-lg transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-rose-600 mt-1 font-medium">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="pt-0.5">
              <label className="inline-flex items-center space-x-2 cursor-pointer text-xs text-slate-600 font-medium">
                <input
                  type="checkbox"
                  {...register('rememberMe')}
                  className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-400"
                />
                <span>Keep me signed in</span>
              </label>
            </div>

            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 via-green-500 to-lime-500 hover:from-emerald-600 hover:via-green-600 hover:to-lime-600 disabled:opacity-60 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </>
              )}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};
