import React, { useState, useMemo } from 'react';
import {
  Search,
  Eye,
  X,
  CheckCircle2,
  Truck,
  Package,
  XCircle,
  Clock,
  Banknote,
  AlertTriangle
} from 'lucide-react';
import { Order, OrderStatus, OrderStatusEnum, formatINR } from '@supermarket/shared';
import { api } from '../../api/client';

interface AdminOrdersPanelProps {
  orders: Order[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  'Order Placed': 'bg-sky-50 text-sky-700 border-sky-200',
  Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Processing: 'bg-amber-50 text-amber-800 border-amber-200',
  'Out for Delivery': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Delivered: 'bg-emerald-600 text-white border-emerald-600',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200'
};

export const AdminOrdersPanel: React.FC<AdminOrdersPanelProps> = ({
  orders,
  onRefresh,
  onNotice
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelConfirmOrder, setCancelConfirmOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.orderStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.customerDetails.fullName.toLowerCase().includes(q) ||
        o.customerDetails.mobileNumber.includes(q) ||
        o.customerDetails.city.toLowerCase().includes(q) ||
        o.items.some((it) => it.name.toLowerCase().includes(q))
      );
    });
  }, [orders, statusFilter, search]);

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    try {
      setUpdatingId(order.orderId);
      const updated = await api.updateOrderStatus(order.orderId, nextStatus);
      await onRefresh();
      if (selectedOrder?.orderId === order.orderId) {
        setSelectedOrder(updated);
      }
      setCancelConfirmOrder(null);
      onNotice(
        'success',
        nextStatus === 'Cancelled'
          ? `Order ${order.orderId} cancelled and inventory restored.`
          : `Order ${order.orderId} updated to "${nextStatus}".`
      );
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Status Filters & Search */}
      <div className="bg-white rounded-3xl border border-emerald-100 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-emerald-50'
              }`}
            >
              All ({orders.length})
            </button>
            {OrderStatusEnum.options.map((st) => {
              const cnt = orders.filter((o) => o.orderStatus === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                    statusFilter === st
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-emerald-50'
                  }`}
                >
                  {st} ({cnt})
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Order ID, customer, mobile..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Orders Table */}
      {filteredOrders.length > 0 ? (
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-emerald-50/60 border-b border-emerald-100 text-slate-600 font-bold uppercase text-[10px]">
                <th className="py-3.5 px-4">Order ID & Date</th>
                <th className="py-3.5 px-4">Customer & Address</th>
                <th className="py-3.5 px-4">Ordered Products</th>
                <th className="py-3.5 px-4">Qty & Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((order) => {
                const c = order.customerDetails;
                const dt = new Date(order.createdAt);
                const dateLabel = dt.toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                });
                const timeLabel = dt.toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit'
                });
                const summaryAddress = `${c.houseNo}, ${c.streetArea}, ${c.city} - ${c.pinCode}`;

                return (
                  <tr key={order.orderId} className="hover:bg-emerald-50/30 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-extrabold text-slate-900">{order.orderId}</div>
                      <div className="text-[10px] text-slate-400 font-semibold mt-0.5">
                        {dateLabel} · {timeLabel}
                      </div>
                      <div className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-700 mt-0.5">
                        <Banknote className="w-3 h-3" />
                        <span>{order.paymentMethod} ({order.paymentStatus})</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-[230px]">
                      <div className="font-extrabold text-slate-900">{c.fullName}</div>
                      <div className="text-[11px] font-semibold text-slate-600">{c.mobileNumber}</div>
                      <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">
                        {summaryAddress}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-[240px]">
                      <div className="space-y-0.5">
                        {order.items.slice(0, 2).map((it, idx) => (
                          <div key={idx} className="text-[11px] text-slate-700 font-semibold truncate">
                            {it.quantity}× {it.name} ({it.packSize})
                          </div>
                        ))}
                        {order.items.length > 2 && (
                          <div className="text-[10px] text-emerald-700 font-bold">
                            +{order.items.length - 2} more product(s)
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-extrabold text-emerald-700">
                        {formatINR(order.totalAmount)}
                      </div>
                      <div className="text-[10px] text-slate-500 font-semibold">
                        {order.totalQuantity} unit(s)
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full border text-[10px] font-extrabold ${
                          STATUS_BADGE[order.orderStatus]
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-emerald-100 p-12 text-center shadow-xs space-y-2">
          <Package className="w-10 h-10 text-emerald-500 mx-auto" />
          <h3 className="font-extrabold text-sm text-slate-900">No Customer Orders Found</h3>
          <p className="text-xs text-slate-500">
            Orders placed by customers on the Retailmedium storefront will appear here in real time.
          </p>
        </div>
      )}

      {/* Order Details & Status Workflow Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-emerald-100 space-y-5 my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-extrabold text-base text-slate-900">
                  Order {selectedOrder.orderId}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Placed on {new Date(selectedOrder.createdAt).toLocaleString('en-IN')} ·{' '}
                  {selectedOrder.paymentMethod} ({selectedOrder.paymentStatus})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Customer Info */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="font-extrabold text-slate-900">
                {selectedOrder.customerDetails.fullName} ·{' '}
                {selectedOrder.customerDetails.mobileNumber}
              </div>
              {selectedOrder.customerDetails.email && (
                <div className="text-slate-600">{selectedOrder.customerDetails.email}</div>
              )}
              <div className="text-slate-700">
                {selectedOrder.customerDetails.houseNo},{' '}
                {selectedOrder.customerDetails.streetArea}
                {selectedOrder.customerDetails.landmark
                  ? `, Near ${selectedOrder.customerDetails.landmark}`
                  : ''}
                , {selectedOrder.customerDetails.city}, {selectedOrder.customerDetails.state} –{' '}
                {selectedOrder.customerDetails.pinCode}
              </div>
              {selectedOrder.customerDetails.deliveryInstructions && (
                <div className="text-emerald-700 font-semibold pt-1">
                  Note: {selectedOrder.customerDetails.deliveryInstructions}
                </div>
              )}
            </div>

            {/* Items */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-900">
                Ordered Items ({selectedOrder.totalQuantity} units)
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl px-4">
                {selectedOrder.items.map((it, i) => (
                  <div key={i} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={it.imageUrl}
                        alt={it.name}
                        className="w-10 h-10 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{it.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {it.packSize} · {it.quantity} × {formatINR(it.sellingPrice)}
                        </div>
                      </div>
                    </div>
                    <div className="font-extrabold text-slate-900 shrink-0">
                      {formatINR(it.lineTotal)}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-xs pt-2 font-bold text-slate-700 px-1">
                <span>
                  Subtotal: {formatINR(selectedOrder.subtotal)} · Delivery:{' '}
                  {selectedOrder.deliveryCharge === 0
                    ? 'FREE'
                    : formatINR(selectedOrder.deliveryCharge)}
                </span>
                <span className="text-sm text-emerald-700 font-extrabold">
                  Total: {formatINR(selectedOrder.totalAmount)}
                </span>
              </div>
            </div>

            {/* Status Update Actions */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-800">Update Order Status</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${
                    STATUS_BADGE[selectedOrder.orderStatus]
                  }`}
                >
                  Current: {selectedOrder.orderStatus}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={
                    updatingId === selectedOrder.orderId ||
                    selectedOrder.orderStatus === 'Cancelled' ||
                    selectedOrder.orderStatus === 'Confirmed'
                  }
                  onClick={() => handleStatusChange(selectedOrder, 'Confirmed')}
                  className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center space-x-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm Order</span>
                </button>

                <button
                  type="button"
                  disabled={
                    updatingId === selectedOrder.orderId ||
                    selectedOrder.orderStatus === 'Cancelled' ||
                    selectedOrder.orderStatus === 'Processing'
                  }
                  onClick={() => handleStatusChange(selectedOrder, 'Processing')}
                  className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-500 text-amber-800 hover:text-white border border-amber-200 text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center space-x-1"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Mark Processing</span>
                </button>

                <button
                  type="button"
                  disabled={
                    updatingId === selectedOrder.orderId ||
                    selectedOrder.orderStatus === 'Cancelled' ||
                    selectedOrder.orderStatus === 'Out for Delivery'
                  }
                  onClick={() => handleStatusChange(selectedOrder, 'Out for Delivery')}
                  className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center space-x-1"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Out for Delivery</span>
                </button>

                <button
                  type="button"
                  disabled={
                    updatingId === selectedOrder.orderId ||
                    selectedOrder.orderStatus === 'Cancelled' ||
                    selectedOrder.orderStatus === 'Delivered'
                  }
                  onClick={() => handleStatusChange(selectedOrder, 'Delivered')}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center space-x-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Delivered</span>
                </button>

                <button
                  type="button"
                  disabled={
                    updatingId === selectedOrder.orderId ||
                    selectedOrder.orderStatus === 'Cancelled' ||
                    selectedOrder.orderStatus === 'Delivered'
                  }
                  onClick={() => setCancelConfirmOrder(selectedOrder)}
                  className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center space-x-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel Order</span>
                </button>
              </div>

              {selectedOrder.stockRestored && (
                <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  Inventory for this cancelled order has already been restored.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cancel Order Confirmation */}
      {cancelConfirmOrder && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-2 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-extrabold text-base text-slate-900">Cancel Order?</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Cancel order <strong>{cancelConfirmOrder.orderId}</strong>? Its reserved stock quantities
              will be restored to inventory once.
            </p>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setCancelConfirmOrder(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={updatingId === cancelConfirmOrder.orderId}
                onClick={() => handleStatusChange(cancelConfirmOrder, 'Cancelled')}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
