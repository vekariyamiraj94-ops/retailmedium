import React, { useEffect, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  MapPin,
  Banknote,
  Package,
  ArrowRight,
  Clock
} from 'lucide-react';
import { Order, formatINR } from '@supermarket/shared';
import { api } from '../api/client';

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const stateOrder = (location.state as any)?.order as Order | undefined;

  const [order, setOrder] = useState<Order | null>(stateOrder || null);
  const [loading, setLoading] = useState(!stateOrder);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    api
      .getOrderById(orderId)
      .then((res) => {
        setOrder(res);
        setError(null);
      })
      .catch((err) => {
        if (!stateOrder) setError(err.message || 'Order not found');
      })
      .finally(() => setLoading(false));
  }, [orderId, stateOrder]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-12">
        <div className="h-80 bg-white rounded-3xl border border-emerald-100 animate-pulse" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-lg mx-auto py-12 text-center">
        <div className="bg-white/95 rounded-3xl border border-emerald-100 p-8 shadow-md space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">Order Not Found</h1>
          <p className="text-xs text-slate-500">{error || 'Unable to locate this order ID.'}</p>
          <Link
            to="/products"
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold shadow-sm"
          >
            <span>Continue Shopping</span>
          </Link>
        </div>
      </div>
    );
  }

  const c = order.customerDetails;
  const fullAddress = [
    c.houseNo,
    c.streetArea,
    c.landmark ? `Near ${c.landmark}` : '',
    `${c.city}, ${c.state} – ${c.pinCode}`
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="max-w-3xl mx-auto space-y-6 pb-16"
    >
      {/* Success Header Card */}
      <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-200 p-8 shadow-lg shadow-emerald-950/5 text-center space-y-3">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-400 via-teal-500 to-indigo-500" />
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25"
        >
          <CheckCircle2 className="w-9 h-9" />
        </motion.div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Your order has been placed successfully!
        </h1>
        <p className="text-xs text-slate-500">
          Thank you for shopping with Retailmedium. Our team is packing your groceries now.
        </p>

        <div className="inline-flex flex-wrap items-center justify-center gap-3 pt-2">
          <span className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
            Order ID: {order.orderId}
          </span>
          <span className="px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold flex items-center space-x-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Order Status: {order.orderStatus}</span>
          </span>
          <span className="px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-extrabold flex items-center space-x-1">
            <Banknote className="w-3.5 h-3.5 text-emerald-600" />
            <span>Payment Method: Cash on Delivery</span>
          </span>
        </div>
      </div>

      {/* Customer & Delivery Address */}
      <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-md shadow-emerald-950/5 space-y-3">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-cyan-400 to-teal-500" />
        <h2 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 pt-1">
          <MapPin className="w-4 h-4 text-emerald-600" />
          <span>Delivery Details</span>
        </h2>
        <div className="text-xs text-slate-700 space-y-1">
          <div className="font-extrabold text-slate-900">{c.fullName}</div>
          <div>Mobile: {c.mobileNumber}</div>
          <div>Address: {fullAddress}</div>
          {c.deliveryInstructions && (
            <div className="text-slate-500">Instructions: {c.deliveryInstructions}</div>
          )}
        </div>
      </div>

      {/* Ordered Products */}
      <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-md shadow-emerald-950/5 space-y-4">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-500" />
        <h2 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 pt-1">
          <Package className="w-4 h-4 text-emerald-600" />
          <span>Ordered Products ({order.totalQuantity} units)</span>
        </h2>

        <div className="divide-y divide-slate-100">
          {order.items.map((item, idx) => (
            <div key={idx} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 truncate">{item.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {item.brand} · {item.packSize} · Qty: {item.quantity} × {formatINR(item.sellingPrice)}
                  </div>
                </div>
              </div>
              <div className="text-xs font-extrabold text-slate-900 shrink-0">
                {formatINR(item.lineTotal)}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{formatINR(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Delivery Charge</span>
            <span>{order.deliveryCharge === 0 ? 'FREE' : formatINR(order.deliveryCharge)}</span>
          </div>
          <div className="flex justify-between text-base font-extrabold text-emerald-700 pt-2 border-t border-slate-100">
            <span>Total Amount (COD)</span>
            <span>{formatINR(order.totalAmount)}</span>
          </div>
        </div>
      </div>

      <div className="flex justify-center">
        <Link
          to="/products"
          className="inline-flex items-center space-x-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-600 hover:to-indigo-700 text-white text-xs font-extrabold shadow-lg shadow-emerald-500/25 transition-all"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </motion.div>
  );
};
