import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  MapPin,
  Banknote,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Truck,
  Tag
} from 'lucide-react';
import {
  CustomerDetails,
  CustomerDetailsSchema,
  OrderItem,
  formatINR
} from '@supermarket/shared';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';

interface CheckoutPageProps {
  customerId: string;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ customerId }) => {
  const navigate = useNavigate();
  const { items, clearCart, syncCartWithDatabase } = useCart();

  const [placing, setPlacing] = useState(false);
  const [validating, setValidating] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);
  const [verifiedSummary, setVerifiedSummary] = useState<{
    valid: boolean;
    items: OrderItem[];
    mrpTotal: number;
    discountTotal: number;
    subtotal: number;
    deliveryCharge: number;
    totalAmount: number;
    errors: { productId: string; message: string }[];
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<CustomerDetails>({
    resolver: zodResolver(CustomerDetailsSchema),
    defaultValues: {
      fullName: '',
      mobileNumber: '',
      email: '',
      houseNo: '',
      streetArea: '',
      landmark: '',
      city: '',
      state: '',
      pinCode: '',
      deliveryInstructions: ''
    }
  });

  useEffect(() => {
    if (items.length === 0) {
      setValidating(false);
      return;
    }
    let mounted = true;
    setValidating(true);
    api
      .validateCart(
        items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          variantIndex: i.variantIndex
        }))
      )
      .then((res) => {
        if (!mounted) return;
        setVerifiedSummary(res);
        if (!res.valid && res.errors.length > 0) {
          setServerError(res.errors.map((e) => e.message).join(' '));
        } else {
          setServerError(null);
        }
      })
      .catch((err) => {
        if (mounted) setServerError(err.message || 'Unable to verify cart stock');
      })
      .finally(() => {
        if (mounted) setValidating(false);
      });
    return () => {
      mounted = false;
    };
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <div className="bg-white/95 rounded-3xl border border-emerald-100 p-8 text-center shadow-md space-y-4">
          <h1 className="text-xl font-extrabold text-slate-900">Your Cart is Empty</h1>
          <p className="text-xs text-slate-500">
            Add groceries to your cart before proceeding to checkout.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold shadow-sm"
          >
            <span>Browse Products</span>
          </Link>
        </div>
      </div>
    );
  }

  const onSubmit = async (customerDetails: CustomerDetails) => {
    try {
      setPlacing(true);
      setServerError(null);
      const res = await api.placeOrder({
        customerId,
        customerDetails,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          variantIndex: i.variantIndex
        })),
        paymentMethod: 'COD'
      });

      clearCart();
      navigate(`/order-confirmation/${res.order.orderId}`, {
        replace: true,
        state: { order: res.order }
      });
    } catch (err: any) {
      setServerError(err.message || 'Could not place order. Please check stock availability.');
      await syncCartWithDatabase();
    } finally {
      setPlacing(false);
    }
  };

  const summaryMrpTotal = verifiedSummary?.mrpTotal ?? items.reduce((s, i) => s + i.mrp * i.quantity, 0);
  const summarySubtotal =
    verifiedSummary?.subtotal ?? items.reduce((s, i) => s + i.sellingPrice * i.quantity, 0);
  const summaryDiscount =
    verifiedSummary?.discountTotal ?? Math.max(0, summaryMrpTotal - summarySubtotal);
  const summaryDelivery = verifiedSummary?.deliveryCharge ?? (summarySubtotal >= 499 ? 0 : 29);
  const summaryTotal = verifiedSummary?.totalAmount ?? summarySubtotal + summaryDelivery;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6 pb-16"
    >
      <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-5 sm:p-6 shadow-md shadow-emerald-950/5 flex flex-wrap items-center justify-between gap-3">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-indigo-500" />
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Checkout</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete your delivery address for Cash on Delivery (COD) supermarket delivery.
            </p>
          </div>
        </div>
        <Link
          to="/cart"
          className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-extrabold text-emerald-700 hover:bg-emerald-50 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Cart</span>
        </Link>
      </div>

      {serverError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start space-x-2.5 shadow-xs"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div>{serverError}</div>
            <Link to="/cart" className="inline-block underline text-rose-900">
              Return to cart to update quantities →
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" noValidate>
        {/* Left: Delivery Address & Payment Method */}
        <div className="lg:col-span-7 space-y-6">
          <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-md shadow-emerald-950/5 space-y-4">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3 pt-1">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>Customer & Delivery Details</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  {...register('fullName')}
                  placeholder="e.g. Aarav Sharma"
                  className={`w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
                    errors.fullName ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors.fullName && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number * (10 digits)
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  {...register('mobileNumber')}
                  placeholder="e.g. 9876543210"
                  className={`w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
                    errors.mobileNumber ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors.mobileNumber && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.mobileNumber.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address (Optional)
              </label>
              <input
                type="email"
                {...register('email')}
                placeholder="you@example.com"
                className={`w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
                  errors.email ? 'border-rose-400' : 'border-slate-200'
                }`}
              />
              {errors.email && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  House / Flat Number *
                </label>
                <input
                  {...register('houseNo')}
                  placeholder="e.g. Flat 302, Green Residency"
                  className={`w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
                    errors.houseNo ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors.houseNo && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.houseNo.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Street / Area *
                </label>
                <input
                  {...register('streetArea')}
                  placeholder="e.g. 12th Main, Indiranagar"
                  className={`w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
                    errors.streetArea ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors.streetArea && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.streetArea.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Landmark (Optional)
                </label>
                <input
                  {...register('landmark')}
                  placeholder="e.g. Near Metro Station"
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">City *</label>
                <input
                  {...register('city')}
                  placeholder="e.g. Bengaluru"
                  className={`w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
                    errors.city ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors.city && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.city.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">State *</label>
                <input
                  {...register('state')}
                  placeholder="e.g. Karnataka"
                  className={`w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
                    errors.state ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors.state && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.state.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  PIN Code * (6 digits)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  {...register('pinCode')}
                  placeholder="e.g. 560038"
                  className={`w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
                    errors.pinCode ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors.pinCode && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.pinCode.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Delivery Instructions (Optional)
              </label>
              <textarea
                rows={2}
                {...register('deliveryInstructions')}
                placeholder="e.g. Call on arrival, leave with security guard..."
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
              />
            </div>
          </div>

          {/* Payment Method: Cash on Delivery (COD) */}
          <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-md shadow-emerald-950/5 space-y-3">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-cyan-500 to-indigo-500" />
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2 pt-1">
              <Banknote className="w-4 h-4 text-emerald-600" />
              <span>Payment Method</span>
            </h2>
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-500 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    Cash on Delivery (COD)
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-800">
                    Pay cash when your order is delivered.
                  </div>
                </div>
              </div>
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-lg shadow-emerald-950/5 space-y-4 sticky top-24">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600" />
          <h2 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3 pt-1">
            Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
          </h2>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1 divide-y divide-slate-100">
            {items.map((item) => {
              const key = `${item.productId}::${item.variantIndex ?? 'base'}`;
              const hasDisc = item.sellingPrice < item.mrp;
              return (
                <div key={key} className="pt-3 first:pt-0 flex items-center justify-between gap-3">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-500 font-semibold">
                        {item.packSize} · Qty: {item.quantity} × {formatINR(item.sellingPrice)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-extrabold text-slate-900">
                      {formatINR(item.sellingPrice * item.quantity)}
                    </div>
                    {hasDisc && (
                      <div className="text-[10px] text-slate-400 line-through">
                        {formatINR(item.mrp * item.quantity)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>MRP Total</span>
              <span>{formatINR(summaryMrpTotal)}</span>
            </div>
            {summaryDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span className="flex items-center space-x-1">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Total Discount</span>
                </span>
                <span>− {formatINR(summaryDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-700 font-semibold">
              <span>Subtotal</span>
              <span>{formatINR(summarySubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span className="flex items-center space-x-1">
                <Truck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Delivery Charge</span>
              </span>
              <span className="font-bold text-emerald-700">
                {summaryDelivery === 0 ? 'FREE' : formatINR(summaryDelivery)}
              </span>
            </div>
            <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
              <span className="text-sm font-extrabold text-slate-900">Grand Total (COD)</span>
              <span className="text-xl font-extrabold bg-gradient-to-r from-emerald-600 to-teal-700 bg-clip-text text-transparent">
                {formatINR(summaryTotal)}
              </span>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            type="submit"
            disabled={placing || validating || (verifiedSummary !== null && !verifiedSummary.valid)}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-600 hover:via-teal-600 hover:to-indigo-700 disabled:opacity-55 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:cursor-not-allowed"
          >
            {placing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Placing COD Order...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Place Order · {formatINR(summaryTotal)}</span>
              </>
            )}
          </motion.button>
        </div>
      </form>
    </motion.div>
  );
};
