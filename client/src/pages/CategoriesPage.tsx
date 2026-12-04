import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Grid } from 'lucide-react';
import { Category } from '@supermarket/shared';
import { api, resolveCategoryImageUrl } from '../api/client';

interface CategoriesPageProps {
  catalogVersion?: number;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({ catalogVersion = 0 }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getCategories()
      .then(setCategories)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [catalogVersion]);

  return (
    <div className="space-y-6 pb-12">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-md shadow-emerald-950/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-indigo-500" />
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
            <Grid className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Shop by Category</h1>
            <p className="text-xs text-slate-500 mt-1">
              Browse all {categories.length} supermarket departments with real Indian grocery packaging and fresh daily stock.
            </p>
          </div>
        </div>
        <span className="px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold shadow-sm self-start sm:self-auto">
          {categories.length} Categories
        </span>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-48 bg-white rounded-3xl border border-emerald-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.025, 0.35), duration: 0.25 }}
              whileHover={{ y: -4 }}
            >
              <Link
                to={`/products?category=${cat.id}`}
                className="group relative overflow-hidden bg-white/95 backdrop-blur-sm rounded-3xl border border-emerald-100 p-3.5 shadow-sm hover:shadow-xl hover:shadow-emerald-500/10 hover:border-emerald-300 transition-all duration-200 flex flex-col items-center text-center justify-between space-y-3 h-full"
              >
                <div className="w-full aspect-square rounded-2xl bg-gradient-to-br from-[#F4F8FC] to-[#EEF5FF] border border-slate-100 p-2.5 flex items-center justify-center overflow-hidden group-hover:border-emerald-200 transition-colors">
                  <img
                    src={resolveCategoryImageUrl(cat.imageUrl)}
                    alt={cat.name}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>

                <div className="w-full space-y-1">
                  <h2 className="font-extrabold text-xs text-slate-900 group-hover:text-emerald-700 leading-snug line-clamp-2 min-h-[2rem] flex items-center justify-center">
                    {cat.name}
                  </h2>
                  <div className="inline-flex items-center justify-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-[11px] font-bold text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <span>{cat.productCount || 0} products</span>
                    <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
