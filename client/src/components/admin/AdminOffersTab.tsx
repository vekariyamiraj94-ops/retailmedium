import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Pencil, Trash2, Percent, X, Calendar } from 'lucide-react';
import { Offer, OfferInput, OfferInputSchema, Product } from '@supermarket/shared';
import { api } from '../../api/client';

interface AdminOffersTabProps {
  offers: Offer[];
  products: Product[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

export const AdminOffersTab: React.FC<AdminOffersTabProps> = ({
  offers,
  products,
  onRefresh,
  onNotice
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Offer | null>(null);

  const form = useForm<OfferInput>({
    resolver: zodResolver(OfferInputSchema),
    defaultValues: {
      title: '',
      description: '',
      discountPercentage: 10,
      startDate: new Date().toISOString().slice(0, 10),
      expiryDate: new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10),
      productIds: [],
      isEnabled: true
    }
  });

  const selectedProductIds = form.watch('productIds') || [];

  const openNew = () => {
    setEditingOffer(null);
    form.reset({
      title: '',
      description: '',
      discountPercentage: 10,
      startDate: new Date().toISOString().slice(0, 10),
      expiryDate: new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10),
      productIds: products[0] ? [products[0].id] : [],
      isEnabled: true
    });
    setModalOpen(true);
  };

  const openEdit = (offer: Offer) => {
    setEditingOffer(offer);
    form.reset({
      title: offer.title,
      description: offer.description,
      discountPercentage: offer.discountPercentage,
      startDate: offer.startDate,
      expiryDate: offer.expiryDate,
      productIds: offer.productIds,
      isEnabled: offer.isEnabled
    });
    setModalOpen(true);
  };

  const toggleProductAssign = (pid: string) => {
    const current = form.getValues('productIds') || [];
    const next = current.includes(pid) ? current.filter((x) => x !== pid) : [...current, pid];
    form.setValue('productIds', next, { shouldValidate: true });
  };

  const onSave = async (data: OfferInput) => {
    try {
      if (editingOffer) {
        await api.updateOffer(editingOffer.id, data);
        onNotice('success', `Offer "${data.title}" updated.`);
      } else {
        await api.createOffer(data);
        onNotice('success', `Offer "${data.title}" created.`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to save offer');
    }
  };

  const handleToggle = async (id: string) => {
    try {
      const updated = await api.toggleOfferStatus(id);
      await onRefresh();
      onNotice('success', `Offer "${updated.title}" ${updated.isEnabled ? 'enabled' : 'disabled'}.`);
    } catch (err: any) {
      onNotice('error', err.message || 'Toggle failed');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteOffer(deleteTarget.id);
      onNotice('success', `Deleted offer "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err: any) {
      onNotice('error', err.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Offers & Discounts</h1>
          <p className="text-xs text-slate-500">
            Create festive campaigns, set percentage discounts, and assign offers to products.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Offer</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {offers.map((o) => (
          <div
            key={o.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-extrabold flex items-center space-x-1">
                  <Percent className="w-3 h-3" />
                  <span>{o.discountPercentage}% OFF</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleToggle(o.id)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                    o.isEnabled
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {o.isEnabled ? 'Active' : 'Disabled'}
                </button>
              </div>
              <h3 className="font-extrabold text-sm text-slate-900">{o.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{o.description}</p>
              <div className="text-[11px] text-slate-500 flex items-center space-x-1.5 pt-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {o.startDate} → {o.expiryDate}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-emerald-700">
                Assigned to {o.productIds.length} product(s)
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => openEdit(o)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center space-x-1"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(o)}
                className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Offer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base text-slate-900">
                {editingOffer ? 'Edit Promotional Offer' : 'Create Promotional Offer'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={form.handleSubmit(onSave)} className="space-y-3.5" noValidate>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Offer Title *</label>
                <input
                  {...form.register('title')}
                  placeholder="e.g. Diwali Staples Saver"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {form.formState.errors.title && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={2}
                  {...form.register('description')}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {form.formState.errors.description && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {form.formState.errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Discount % *</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    {...form.register('discountPercentage')}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    {...form.register('startDate')}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Expiry Date *</label>
                  <input
                    type="date"
                    {...form.register('expiryDate')}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Assign Products ({selectedProductIds.length} selected) *
                </label>
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-slate-50">
                  {products.map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center space-x-2 text-xs p-1.5 rounded-lg hover:bg-white cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedProductIds.includes(p.id)}
                        onChange={() => toggleProductAssign(p.id)}
                        className="w-3.5 h-3.5 text-emerald-600 rounded"
                      />
                      <span className="truncate">{p.name}</span>
                    </label>
                  ))}
                </div>
                {form.formState.errors.productIds && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {form.formState.errors.productIds.message}
                  </p>
                )}
              </div>

              <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  {...form.register('isEnabled')}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <span>Offer Active Immediately</span>
              </label>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  Save Offer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-extrabold text-base text-slate-900">Delete Offer?</h3>
            <p className="text-xs text-slate-500">
              Delete <strong>"{deleteTarget.title}"</strong> permanently?
            </p>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
