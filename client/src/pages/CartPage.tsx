import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Tag,
  Truck
} from 'lucide-react';
import { formatINR, FREE_DELIVERY_THRESHOLD } from '@supermarket/shared';
import { useCart } from '../context/CartContext';

export const CartPage: React.FC = () => {
  const {
    items,
    totalItems,
    mrpTotal,
    subtotal,
    discountTotal,
    deliveryCharge,
    grandTotal,
    stockBanner,
    updateQuantity,
    removeFromCart,
    syncCartWithDatabase
  } = useCart();

  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    syncCartWithDatabase();
  }, [syncCartWithDatabase]);

  const hasStockIssue = items.some(
    (item) => !item.isAvailable || item.stockQuantity <= 0 || item.quantity > item.stockQuantity
  );

  const handleQty = (productId: string, variantIndex: number | undefined, nextQty: number) => {
    const key = `${productId}::${variantIndex ?? 'base'}`;
    const res = updateQuantity(productId, nextQty, variantIndex);
    if (!res.ok && res.message) {
      setItemErrors((prev) => ({ ...prev, [key]: res.message! }));
    } else {
      setItemErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  if (items.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto py-12 pb-16"
      >
        <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-10 text-center shadow-lg shadow-emerald-950/5 space-y-4">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-indigo-500" />
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-500/20">
            <ShoppingCart className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">Your Shopping Cart is Empty</h1>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Explore fresh groceries, dairy, snacks, and household essentials across 18 departments and add items to your cart.
          </p>
          <div className="pt-2">
            <Link
              to="/products"
              className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-600 hover:to-indigo-700 text-white text-xs font-extrabold shadow-md shadow-emerald-500/20 transition-all"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6 pb-14"
    >
      <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-5 sm:p-6 shadow-md shadow-emerald-950/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Your Shopping Cart ({totalItems} item{totalItems === 1 ? '' : 's'})
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Review quantities and prices in Indian Rupees (₹) before proceeding to Cash on Delivery checkout.
            </p>
          </div>
        </div>

        <Link
          to="/products"
          className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-50 text-xs font-extrabold text-emerald-700 self-start sm:self-auto transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Continue Shopping</span>
        </Link>
      </div>

      {(stockBanner || hasStockIssue) && (
        <div className="p-4 rounded-2xl bg-amber-50/95 border border-amber-200 text-amber-900 text-xs font-bold flex items-start space-x-2.5 shadow-xs">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {stockBanner ||
              'One or more items in your cart have updated stock availability. Please adjust quantities before checkout.'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cart Items List */}
        <div className="lg:col-span-8 space-y-3">
          {items.map((item) => {
            const key = `${item.productId}::${item.variantIndex ?? 'base'}`;
            const hasDiscount = item.sellingPrice < item.mrp;
            const outOfStock = !item.isAvailable || item.stockQuantity <= 0;
            const overStock = item.quantity > item.stockQuantity;
            const lineTotal = item.sellingPrice * item.quantity;

            return (
              <motion.div
                key={key}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-white/95 backdrop-blur-sm rounded-3xl border p-4 sm:p-5 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  outOfStock || overStock ? 'border-rose-300 bg-rose-50/30' : 'border-emerald-100'
                }`}
              >
                <div className="flex items-start space-x-4 min-w-0">
                  <Link
                    to={`/products/${item.productId}`}
                    className="w-20 h-20 rounded-2xl bg-gradient-to-b from-white to-slate-50 border border-slate-200/80 p-1.5 flex items-center justify-center shrink-0"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="max-w-full max-h-full object-contain"
                    />
                  </Link>

                  <div className="min-w-0 space-y-1">
                    <div className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-wide">
                      {item.brand} · {item.packSize}
                    </div>
                    <Link
                      to={`/products/${item.productId}`}
                      className="font-extrabold text-sm text-slate-900 hover:text-emerald-700 line-clamp-1"
                    >
                      {item.name}
                    </Link>

                    <div className="flex items-baseline space-x-2">
                      <span className="font-extrabold text-sm text-emerald-700">
                        {formatINR(item.sellingPrice)}
                      </span>
                      {hasDiscount && (
                        <span className="text-xs text-slate-400 line-through">
                          MRP {formatINR(item.mrp)}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">per unit</span>
                    </div>

                    <div className="text-[11px] font-bold">
                      {outOfStock ? (
                        <span className="text-rose-600">Out of Stock — please remove to checkout</span>
                      ) : overStock ? (
                        <span className="text-rose-600">
                          Only {item.stockQuantity} available in stock — reduce quantity
                        </span>
                      ) : item.stockQuantity <= 10 ? (
                        <span className="text-amber-600">Only {item.stockQuantity} left in stock</span>
                      ) : (
                        <span className="text-emerald-600">
                          In Stock – {item.stockQuantity} available
                        </span>
                      )}
                    </div>

                    {itemErrors[key] && (
                      <div className="text-[11px] font-bold text-rose-600">{itemErrors[key]}</div>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-base font-extrabold text-slate-900">
                      {formatINR(lineTotal)}
                    </div>
                    {hasDiscount && (
                      <div className="text-[10px] font-bold text-emerald-700">
                        Save {formatINR((item.mrp - item.sellingPrice) * item.quantity)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <div className="inline-flex items-center rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 overflow-hidden shadow-2xs">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() => handleQty(item.productId, item.variantIndex, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="px-2.5 py-1.5 text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-extrabold text-slate-900 select-none">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleQty(item.productId, item.variantIndex, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="px-2.5 py-1.5 text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.variantIndex)}
                      aria-label="Remove item"
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Cart Summary */}
        <div className="lg:col-span-4 relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-lg shadow-emerald-950/5 space-y-4 sticky top-24">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600" />
          <h2 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3 pt-1">
            Bill Summary
          </h2>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>MRP Total ({totalItems} items)</span>
              <span className="font-semibold">{formatINR(mrpTotal)}</span>
            </div>

            {discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span className="flex items-center space-x-1">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Product Discount</span>
                </span>
                <span>− {formatINR(discountTotal)}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-700 font-semibold">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>

            <div className="flex justify-between text-slate-600">
              <span className="flex items-center space-x-1">
                <Truck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Delivery Charge</span>
              </span>
              <span className="font-bold text-emerald-700">
                {deliveryCharge === 0 ? 'FREE' : formatINR(deliveryCharge)}
              </span>
            </div>

            {subtotal < FREE_DELIVERY_THRESHOLD && (
              <div className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-50 to-cyan-50 border border-emerald-200/70 text-[11px] text-emerald-800 font-semibold">
                Add {formatINR(FREE_DELIVERY_THRESHOLD - subtotal)} more for FREE delivery!
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
              <span className="text-sm font-extrabold text-slate-900">Grand Total</span>
              <span className="text-xl font-extrabold bg-gradient-to-r from-emerald-600 to-teal-700 bg-clip-text text-transparent">
                {formatINR(grandTotal)}
              </span>
            </div>
          </div>

          {hasStockIssue ? (
            <button
              type="button"
              disabled
              className="w-full py-3.5 rounded-xl bg-slate-200 text-slate-400 font-extrabold text-xs flex items-center justify-center space-x-2 cursor-not-allowed"
            >
              <span>Resolve Stock Issues to Checkout</span>
            </button>
          ) : (
            <Link
              to="/checkout"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-600 hover:via-teal-600 hover:to-indigo-700 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}

          <p className="text-[11px] text-center text-slate-400">
            Cash on Delivery (COD) available · Stock verified at order placement
          </p>
        </div>
      </div>
    </motion.div>
  );
};
