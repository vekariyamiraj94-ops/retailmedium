import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Tag, Sparkles, Layers, ShoppingCart, Plus, Minus } from 'lucide-react';
import { Product, formatINR } from '@supermarket/shared';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { items, getProductQuantityInCart, addToCart, updateQuantity } = useCart();
  const [inlineMsg, setInlineMsg] = useState<string | null>(null);

  const hasDiscount =
    product.discountedPrice !== null &&
    product.discountedPrice !== undefined &&
    product.discountedPrice < product.price;

  const discountPct = hasDiscount
    ? Math.round(((product.price - product.discountedPrice!) / product.price) * 100)
    : 0;

  const sellingPrice = hasDiscount ? product.discountedPrice! : product.price;
  const packSize = product.packSize || product.variants?.[0]?.size || `1 ${product.unit}`;
  const availableStock = Math.max(0, product.stockQuantity);
  const inStock = product.isAvailable && availableStock > 0;
  const variantCount = product.variants?.length || 0;

  const matchedItem = items.find((i) => i.productId === product.id);
  const activeVariantIdx = matchedItem?.variantIndex;
  const qtyInCart = getProductQuantityInCart(product.id);

  const showTempMsg = (msg: string) => {
    setInlineMsg(msg);
    setTimeout(() => setInlineMsg(null), 3000);
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = addToCart(product, 1, activeVariantIdx);
    if (!res.ok && res.message) {
      showTempMsg(res.message);
    }
  };

  const handleIncrease = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const baseQty = matchedItem ? matchedItem.quantity : qtyInCart;
    const res = updateQuantity(product.id, baseQty + 1, activeVariantIdx);
    if (!res.ok && res.message) {
      showTempMsg(res.message);
    }
  };

  const handleDecrease = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const baseQty = matchedItem ? matchedItem.quantity : qtyInCart;
    updateQuantity(product.id, baseQty - 1, activeVariantIdx);
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="group relative bg-white/95 backdrop-blur-sm rounded-3xl border border-emerald-100/90 overflow-hidden shadow-md shadow-emerald-950/5 hover:shadow-xl hover:shadow-emerald-500/10 hover:border-emerald-300 transition-all duration-200 flex flex-col"
    >
      {/* Top gradient hairline */}
      <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500 opacity-80 group-hover:opacity-100 transition-opacity" />

      {/* Crisp white product packaging frame */}
      <Link
        to={`/products/${product.id}`}
        className="relative h-48 bg-gradient-to-b from-white to-slate-50/70 p-4 overflow-hidden border-b border-slate-100 flex items-center justify-center"
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          className="max-h-full max-w-full w-auto h-full object-contain group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {hasDiscount && (
            <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 text-white text-[10px] font-extrabold shadow-sm flex items-center space-x-1">
              <Tag className="w-3 h-3" />
              <span>{discountPct}% OFF</span>
            </span>
          )}
          {product.isNewArrival && inStock && (
            <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-[10px] font-extrabold shadow-sm flex items-center space-x-1">
              <Sparkles className="w-2.5 h-2.5" />
              <span>New</span>
            </span>
          )}
        </div>

        {product.isFeatured && inStock && (
          <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[10px] font-bold shadow-sm">
            Featured
          </span>
        )}

        {!inStock && (
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center">
            <span className="px-3.5 py-1 rounded-full bg-white text-rose-700 text-xs font-extrabold shadow-md">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3 bg-gradient-to-b from-white via-white to-emerald-50/30">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 truncate">
              {product.categoryName || 'Supermarket'}
            </span>
            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wide truncate">
              {product.brand || 'Retailmedium'}
            </span>
          </div>

          <Link to={`/products/${product.id}`}>
            <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 bg-slate-100/90 px-2 py-0.5 rounded-md border border-slate-200/60">
              {packSize}
            </span>
            {variantCount > 1 && (
              <span className="inline-flex items-center space-x-0.5 text-[10px] text-teal-700 font-bold">
                <Layers className="w-2.5 h-2.5" />
                <span>{variantCount} sizes</span>
              </span>
            )}
          </div>

          <div className="mt-2 text-[11px] font-bold">
            {inStock ? (
              availableStock <= 10 ? (
                <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/70">
                  Only {availableStock} left
                </span>
              ) : (
                <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  In Stock – {availableStock} available
                </span>
              )
            ) : (
              <span className="inline-block px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 border border-rose-200/70">
                Out of Stock
              </span>
            )}
          </div>
        </div>

        {/* Footer: Selling Price, MRP & Add to Cart */}
        <div className="pt-3 border-t border-emerald-100/70 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-baseline space-x-1.5">
                <span className="text-base font-extrabold bg-gradient-to-r from-emerald-700 to-teal-700 bg-clip-text text-transparent">
                  {formatINR(sellingPrice)}
                </span>
                {hasDiscount && (
                  <span className="text-[11px] text-slate-400 line-through font-medium">
                    {formatINR(product.price)}
                  </span>
                )}
              </div>
            </div>

            {!inStock ? (
              <button
                type="button"
                disabled
                className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 text-xs font-bold cursor-not-allowed"
              >
                Out of Stock
              </button>
            ) : qtyInCart > 0 ? (
              <div className="inline-flex items-center rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20 overflow-hidden">
                <button
                  type="button"
                  onClick={handleDecrease}
                  aria-label="Decrease quantity"
                  className="px-2.5 py-1.5 hover:bg-black/10 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-extrabold">{qtyInCart}</span>
                <button
                  type="button"
                  onClick={handleIncrease}
                  aria-label="Increase quantity"
                  className="px-2.5 py-1.5 hover:bg-black/10 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={handleAdd}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-500 hover:to-teal-600 text-emerald-700 hover:text-white border border-emerald-300 hover:border-transparent text-xs font-extrabold transition-all shadow-xs flex items-center space-x-1 cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Add</span>
              </motion.button>
            )}
          </div>

          {inlineMsg && (
            <div className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
              {inlineMsg}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
