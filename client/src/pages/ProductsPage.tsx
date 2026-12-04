import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Tag, RotateCcw, ShoppingBag, Sparkles } from 'lucide-react';
import { Category, Product } from '@supermarket/shared';
import { api } from '../api/client';
import { ProductCard } from '../components/ProductCard';

interface ProductsPageProps {
  catalogVersion?: number;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({ catalogVersion = 0 }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedCategoryId = searchParams.get('category') || 'all';
  const search = searchParams.get('search') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = (searchParams.get('sort') as 'newest' | 'price_asc' | 'price_desc') || 'newest';
  const offersOnly = searchParams.get('offers') === 'true';
  const newArrivalsOnly = searchParams.get('newArrivals') === 'true';

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const updateParam = (key: string, value: string | boolean) => {
    const next = new URLSearchParams(searchParams);
    if (
      value === '' ||
      value === false ||
      (key === 'category' && value === 'all') ||
      (key === 'sort' && value === 'newest')
    ) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    api.getCategories().then(setCategories).catch(console.error);
  }, [catalogVersion]);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const list = await api.getProducts({
        search: search.trim() || undefined,
        categoryId: selectedCategoryId === 'all' ? undefined : selectedCategoryId,
        minPrice: minPrice !== '' ? minPrice : undefined,
        maxPrice: maxPrice !== '' ? maxPrice : undefined,
        sort,
        offersOnly: offersOnly ? 'true' : undefined,
        newArrivals: newArrivalsOnly ? 'true' : undefined
      });
      setProducts(list);
    } catch (err) {
      console.error('Products fetch failed:', err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategoryId, minPrice, maxPrice, sort, offersOnly, newArrivalsOnly]);

  useEffect(() => {
    const t = setTimeout(loadProducts, 150);
    return () => clearTimeout(t);
  }, [loadProducts, catalogVersion]);

  const resetFilters = () => {
    setSearchParams({});
  };

  const activeCategory = categories.find((c) => c.id === selectedCategoryId);

  return (
    <div className="space-y-6 pb-12">
      {/* Page Title */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-md shadow-emerald-950/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {activeCategory
                ? `${activeCategory.icon} ${activeCategory.name}`
                : 'All Supermarket Products'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeCategory
                ? activeCategory.description
                : 'Browse fresh groceries, daily essentials, Indian spices, and festive offers across 18 departments.'}
            </p>
          </div>
        </div>

        <span className="text-xs font-extrabold text-white bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-1.5 rounded-full shadow-sm self-start sm:self-auto">
          {products.length} product{products.length === 1 ? '' : 's'} found
        </span>
      </motion.div>

      {/* Filter Toolbar */}
      <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100/90 p-5 shadow-md shadow-emerald-950/5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => updateParam('search', e.target.value)}
              placeholder="Search brand or item (Atta, Amul, Tata Tea)..."
              className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            />
          </div>

          {/* Category filter */}
          <div className="md:col-span-3">
            <select
              aria-label="Filter by category"
              value={selectedCategoryId}
              onChange={(e) => updateParam('category', e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name} ({c.productCount || 0})
                </option>
              ))}
            </select>
          </div>

          {/* Price Range in INR */}
          <div className="md:col-span-3 flex items-center space-x-2">
            <input
              type="number"
              min="0"
              step="10"
              value={minPrice}
              onChange={(e) => updateParam('minPrice', e.target.value)}
              placeholder="Min ₹"
              className="w-full px-3 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <span className="text-slate-400 text-xs">-</span>
            <input
              type="number"
              min="0"
              step="10"
              value={maxPrice}
              onChange={(e) => updateParam('maxPrice', e.target.value)}
              placeholder="Max ₹"
              className="w-full px-3 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Sort */}
          <div className="md:col-span-2">
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center space-x-2 cursor-pointer font-bold text-slate-700 px-3 py-1.5 rounded-xl bg-rose-50/70 border border-rose-100 hover:bg-rose-50 transition-colors">
              <input
                type="checkbox"
                checked={offersOnly}
                onChange={(e) => updateParam('offers', e.target.checked)}
                className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500"
              />
              <Tag className="w-3.5 h-3.5 text-rose-600" />
              <span>Discounted Offers Only</span>
            </label>

            <label className="inline-flex items-center space-x-2 cursor-pointer font-bold text-slate-700 px-3 py-1.5 rounded-xl bg-amber-50/70 border border-amber-100 hover:bg-amber-50 transition-colors">
              <input
                type="checkbox"
                checked={newArrivalsOnly}
                onChange={(e) => updateParam('newArrivals', e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500"
              />
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>New Arrivals Only</span>
            </label>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-72 bg-white rounded-3xl border border-emerald-100 animate-pulse" />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="bg-white/95 rounded-3xl border border-emerald-100 p-12 text-center shadow-sm space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center mx-auto text-emerald-600">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h3 className="font-extrabold text-sm text-slate-900">No products match your filters</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try clearing your price range or choosing a different supermarket category.
          </p>
          <button
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-xs shadow-md cursor-pointer"
          >
            Show All Products
          </button>
        </div>
      )}
    </div>
  );
};
