import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Package,
  CheckCircle2,
  AlertCircle,
  Tag,
  Sparkles,
  Layers,
  ShoppingCart,
  Plus,
  Minus
} from 'lucide-react';
import { Product, formatINR } from '@supermarket/shared';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';

interface ProductDetailPageProps {
  catalogVersion?: number;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ catalogVersion = 0 }) => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const { addToCart, updateQuantity, getProductQuantityInCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cartFeedback, setCartFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    setError(null);
    api
      .getProductById(productId)
      .then((p) => {
        setProduct(p);
      })
      .catch(() => setError('Product could not be found.'))
      .finally(() => setLoading(false));
  }, [productId, catalogVersion]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="h-96 bg-white rounded-3xl border border-emerald-100 animate-pulse" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-4">
        <div className="bg-white/95 rounded-3xl border border-emerald-100 p-8 shadow-md space-y-3">
          <h1 className="text-lg font-extrabold text-slate-900">Product Not Found</h1>
          <p className="text-xs text-slate-500">
            {error || 'This product is no longer available in our supermarket catalog.'}
          </p>
          <Link
            to="/products"
            className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Products</span>
          </Link>
        </div>
      </div>
    );
  }

  const variants = product.variants && product.variants.length > 0 ? product.variants : null;
  const activeVariant = variants ? variants[selectedVariantIdx] || variants[0] : null;
  const activeVariantParam = variants ? selectedVariantIdx : undefined;

  const activePrice = activeVariant ? activeVariant.price : product.price;
  const activeDiscountedPrice = activeVariant
    ? activeVariant.discountedPrice ?? null
    : product.discountedPrice;
  const activeStock = Math.max(0, product.stockQuantity);

  const hasDiscount =
    activeDiscountedPrice !== null &&
    activeDiscountedPrice !== undefined &&
    activeDiscountedPrice < activePrice;

  const discountPct = hasDiscount
    ? Math.round(((activePrice - activeDiscountedPrice!) / activePrice) * 100)
    : 0;

  const inStock = product.isAvailable && activeStock > 0;
  const qtyInCart = getProductQuantityInCart(product.id, activeVariantParam);

  const handleAddToCart = () => {
    const res = addToCart(product, 1, activeVariantParam);
    if (res.ok) {
      setCartFeedback({ type: 'ok', text: `Added "${product.name}" to your cart.` });
    } else if (res.message) {
      setCartFeedback({ type: 'err', text: res.message });
    }
  };

  const handleQtyChange = (nextQty: number) => {
    const res = updateQuantity(product.id, nextQty, activeVariantParam);
    if (!res.ok && res.message) {
      setCartFeedback({ type: 'err', text: res.message });
    } else {
      setCartFeedback(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-5xl mx-auto space-y-6 pb-12"
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white/95 border border-emerald-200/80 hover:bg-emerald-50 text-xs font-bold text-slate-700 shadow-xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-emerald-600" />
          <span>Back</span>
        </button>

        <div className="text-xs text-slate-500 flex items-center space-x-1.5">
          <Link to="/" className="hover:text-emerald-700 font-medium">
            Home
          </Link>
          <span>/</span>
          <Link to={`/products?category=${product.categoryId}`} className="hover:text-emerald-700 font-medium">
            {product.categoryName || 'Products'}
          </Link>
          <span>/</span>
          <span className="font-bold text-slate-800 truncate max-w-[180px]">{product.name}</span>
        </div>
      </div>

      <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl shadow-xl shadow-emerald-950/5 border border-emerald-100 grid grid-cols-1 md:grid-cols-2">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-indigo-500 z-10" />

        {/* Clean White Packaging Image Container */}
        <div className="relative h-80 md:h-auto min-h-[340px] bg-gradient-to-b from-white to-slate-50/80 p-8 flex items-center justify-center border-b md:border-b-0 md:border-r border-slate-100">
          <motion.img
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35 }}
            src={product.imageUrl}
            alt={product.name}
            className="max-h-72 max-w-full w-auto h-full object-contain"
          />
          <div className="absolute top-4 left-4 flex flex-col gap-2">
            {hasDiscount && (
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 text-white text-xs font-extrabold shadow-md flex items-center space-x-1">
                <Tag className="w-3.5 h-3.5" />
                <span>Save {discountPct}%</span>
              </span>
            )}
            {product.isNewArrival && (
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-xs font-extrabold shadow-md flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>New Arrival</span>
              </span>
            )}
          </div>
        </div>

        {/* Details, Stock & Add to Cart */}
        <div className="p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Link
                to={`/products?category=${product.categoryId}`}
                className="inline-block px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold transition-colors"
              >
                {product.categoryName || 'Supermarket'}
              </Link>
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-500">
                Brand: {product.brand || 'Retailmedium'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
              {product.name}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

            {variants && variants.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Select Pack Size</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v, idx) => {
                    const selected = idx === selectedVariantIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSelectedVariantIdx(idx);
                          setCartFeedback(null);
                        }}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          selected
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-transparent shadow-md shadow-emerald-500/20'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        <div>{v.size}</div>
                        <div className={`text-[10px] ${selected ? 'text-emerald-50' : 'text-slate-500'}`}>
                          {formatINR(v.discountedPrice ?? v.price)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pricing box in INR */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-cyan-50/70 border border-emerald-200/70 space-y-1">
              <div className="text-xs font-semibold text-slate-500">
                {activeVariant ? `Price for ${activeVariant.size}` : `Price per ${product.unit}`}
              </div>
              {hasDiscount ? (
                <div className="flex items-baseline flex-wrap gap-3">
                  <span className="text-3xl font-extrabold bg-gradient-to-r from-emerald-700 to-teal-700 bg-clip-text text-transparent">
                    {formatINR(activeDiscountedPrice!)}
                  </span>
                  <span className="text-base text-slate-400 line-through font-semibold">
                    MRP {formatINR(activePrice)}
                  </span>
                  <span className="text-xs font-extrabold text-rose-600">
                    You save {formatINR(activePrice - activeDiscountedPrice!)}
                  </span>
                </div>
              ) : (
                <div className="text-3xl font-extrabold text-slate-900">
                  {formatINR(activePrice)}
                </div>
              )}
            </div>

            {/* Availability & Pack Size */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200">
                <div className="text-slate-400 font-semibold text-[11px]">Availability</div>
                <div className="mt-1 font-bold flex items-center space-x-1.5">
                  {inStock ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className={activeStock <= 10 ? 'text-amber-600' : 'text-emerald-700'}>
                        {activeStock <= 10
                          ? `Only ${activeStock} left`
                          : `In Stock – ${activeStock} available`}
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span className="text-rose-700">Out of Stock</span>
                    </>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200">
                <div className="text-slate-400 font-semibold text-[11px]">Pack Size & Unit</div>
                <div className="mt-1 font-bold text-slate-800 flex items-center space-x-1.5">
                  <Package className="w-4 h-4 text-teal-600" />
                  <span>{activeVariant?.size || product.packSize || `1 ${product.unit}`}</span>
                </div>
              </div>
            </div>

            {cartFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-bold border ${
                  cartFeedback.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {cartFeedback.text}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-3">
              {!inStock ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 py-3 px-5 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 font-extrabold text-xs cursor-not-allowed"
                >
                  Out of Stock
                </button>
              ) : qtyInCart > 0 ? (
                <div className="flex items-center space-x-3 flex-1">
                  <div className="inline-flex items-center rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleQtyChange(qtyInCart - 1)}
                      className="px-4 py-3 hover:bg-black/10 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 text-sm font-extrabold">{qtyInCart}</span>
                    <button
                      type="button"
                      onClick={() => handleQtyChange(qtyInCart + 1)}
                      className="px-4 py-3 hover:bg-black/10 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <Link
                    to="/cart"
                    className="flex-1 text-center py-3 px-4 rounded-xl bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-slate-800 hover:to-indigo-900 text-white font-extrabold text-xs shadow-md transition-all"
                  >
                    Go to Cart
                  </Link>
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-600 hover:via-teal-600 hover:to-indigo-700 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add to Cart</span>
                </motion.button>
              )}

              <Link
                to={`/products?category=${product.categoryId}`}
                className="py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 font-bold text-xs transition-colors"
              >
                More in {product.categoryName || 'Category'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
