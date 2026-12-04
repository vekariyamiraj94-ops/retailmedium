import React, { useState } from 'react';
import { Boxes, AlertTriangle, XCircle, Check, Plus, Minus, Search } from 'lucide-react';
import { Product, formatINR } from '@supermarket/shared';
import { api } from '../../api/client';

interface AdminInventoryTabProps {
  products: Product[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

export const AdminInventoryTab: React.FC<AdminInventoryTabProps> = ({
  products,
  onRefresh,
  onNotice
}) => {
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [search, setSearch] = useState('');
  const [draftStock, setDraftStock] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.brand || '').toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'low') return p.isAvailable && p.stockQuantity > 0 && p.stockQuantity <= 10;
    if (filter === 'out') return p.stockQuantity === 0 || !p.isAvailable;
    return true;
  });

  const getStockValue = (p: Product) =>
    draftStock[p.id] !== undefined ? draftStock[p.id] : p.stockQuantity;

  const handleSaveStock = async (p: Product, nextQty?: number) => {
    const qty = Math.max(0, nextQty !== undefined ? nextQty : getStockValue(p));
    try {
      setSavingId(p.id);
      await api.updateProductStock(p.id, {
        stockQuantity: qty,
        ...(qty > 0 ? { isAvailable: true } : {})
      });
      setDraftStock((prev) => {
        const copy = { ...prev };
        delete copy[p.id];
        return copy;
      });
      await onRefresh();
      onNotice('success', `Updated stock for "${p.name}" to ${qty} units.`);
    } catch (err: any) {
      onNotice('error', err.message || 'Stock update failed');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Inventory Management</h1>
          <p className="text-xs text-slate-500">
            Monitor low-stock alerts, out-of-stock SKUs, and adjust shelf quantities in real time.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer ${
              filter === 'all'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            <span>All Items ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('low')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer ${
              filter === 'low'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>
              Low Stock (
              {products.filter((p) => p.isAvailable && p.stockQuantity > 0 && p.stockQuantity <= 10).length}
              )
            </span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('out')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer ${
              filter === 'out'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>
              Out of Stock ({products.filter((p) => p.stockQuantity === 0 || !p.isAvailable).length})
            </span>
          </button>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by product or brand..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Unit Price (INR)</th>
              <th className="py-3 px-4">Total / Sold / Avail</th>
              <th className="py-3 px-4">Update Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((p) => {
              const currentDraft = getStockValue(p);
              const changed = currentDraft !== p.stockQuantity;
              const isOut = p.stockQuantity === 0 || !p.isAvailable;
              const isLow = !isOut && p.stockQuantity <= 10;

              return (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-3">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                      />
                      <div>
                        <div className="font-bold text-slate-900">{p.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {p.brand || 'Retailmedium'} · {p.unit}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{p.categoryName}</td>
                  <td className="py-3 px-4 font-bold text-slate-800">
                    {formatINR(p.discountedPrice ?? p.price)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-1">
                      {isOut ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[11px]">
                          Out of Stock
                        </span>
                      ) : isLow ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                          Low ({p.stockQuantity})
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px]">
                          In Stock ({p.stockQuantity})
                        </span>
                      )}
                      <div className="text-[10px] text-slate-500 font-semibold">
                        Total: {p.stockQuantity + (p.soldQuantity || 0)} · Sold: {p.soldQuantity || 0}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setDraftStock((prev) => ({
                            ...prev,
                            [p.id]: Math.max(0, currentDraft - 5)
                          }))
                        }
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                        title="Decrease by 5"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        value={currentDraft}
                        onChange={(e) =>
                          setDraftStock((prev) => ({
                            ...prev,
                            [p.id]: Math.max(0, parseInt(e.target.value || '0', 10))
                          }))
                        }
                        className="w-20 px-2.5 py-1.5 text-xs font-bold text-center border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraftStock((prev) => ({
                            ...prev,
                            [p.id]: currentDraft + 10
                          }))
                        }
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                        title="Add 10 units"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!changed || savingId === p.id}
                        onClick={() => handleSaveStock(p)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1 transition-colors ${
                          changed
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
