import React, { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Pencil, Trash2, Search, X, Layers } from 'lucide-react';
import {
  Category,
  Product,
  ProductInput,
  ProductInputSchema,
  ProductUnitEnum,
  formatINR
} from '@supermarket/shared';
import { api } from '../../api/client';
import { ImageUploadField } from '../ImageUploadField';

interface AdminProductsTabProps {
  categories: Category[];
  products: Product[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  categories,
  products,
  onRefresh,
  onNotice
}) => {
  const [prodSearch, setProdSearch] = useState('');
  const [prodCategoryFilter, setProdCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const form = useForm<ProductInput>({
    resolver: zodResolver(ProductInputSchema),
    defaultValues: {
      name: '',
      brand: 'Retailmedium Fresh',
      categoryId: '',
      description: '',
      price: 50,
      discountedPrice: null,
      unit: 'kg',
      stockQuantity: 10,
      isAvailable: true,
      isFeatured: false,
      isNewArrival: true,
      variants: [],
      imageUrl: ''
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'variants'
  });

  const openAdd = () => {
    setEditingProduct(null);
    form.reset({
      name: '',
      brand: 'Retailmedium Fresh',
      categoryId: categories[0]?.id || '',
      description: '',
      price: 50,
      discountedPrice: null,
      unit: 'kg',
      stockQuantity: 25,
      isAvailable: true,
      isFeatured: false,
      isNewArrival: true,
      variants: [],
      imageUrl: ''
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    form.reset({
      name: p.name,
      brand: p.brand || 'Retailmedium Fresh',
      categoryId: p.categoryId,
      description: p.description,
      price: p.price,
      discountedPrice: p.discountedPrice,
      unit: p.unit,
      stockQuantity: p.stockQuantity,
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
      isNewArrival: !!p.isNewArrival,
      variants: p.variants || [],
      imageUrl: p.imageUrl
    });
    setModalOpen(true);
  };

  const onSave = async (data: ProductInput) => {
    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct.id, data);
        onNotice('success', `Product "${data.name}" updated successfully.`);
      } else {
        await api.createProduct(data);
        onNotice('success', `Product "${data.name}" added to supermarket catalog.`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to save product');
    }
  };

  const handleToggleAvail = async (p: Product) => {
    try {
      const updated = await api.toggleProductAvailability(p.id);
      await onRefresh();
      onNotice('success', `"${updated.name}" is now ${updated.isAvailable ? 'Available' : 'Hidden'}.`);
    } catch (err: any) {
      onNotice('error', err.message || 'Toggle failed');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteProduct(deleteTarget.id);
      onNotice('success', `Deleted product "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to delete product');
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesCat = prodCategoryFilter === 'all' || p.categoryId === prodCategoryFilter;
    const matchesSearch =
      p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
      (p.brand || '').toLowerCase().includes(prodSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Product Management</h1>
          <p className="text-xs text-slate-500">
            Manage SKUs, INR prices, pack size variants, featured shelves, and new arrivals.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={prodSearch}
            onChange={(e) => setProdSearch(e.target.value)}
            placeholder="Search products or brand name..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={prodCategoryFilter}
          onChange={(e) => setProdCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
        >
          <option value="all">All Categories ({products.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name} ({c.productCount || 0})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Price (INR ₹)</th>
              <th className="py-3 px-4">Variants & Stock</th>
              <th className="py-3 px-4">Visibility</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredProducts.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4">
                  <div className="flex items-center space-x-3">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                    />
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <span>{p.name}</span>
                        {p.isFeatured && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold">
                            Featured
                          </span>
                        )}
                        {p.isNewArrival && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                            New
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {p.brand || 'Retailmedium'} · {p.unit}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-slate-600">{p.categoryName}</td>
                <td className="py-3 px-4">
                  {p.discountedPrice && p.discountedPrice < p.price ? (
                    <div>
                      <span className="font-bold text-emerald-700">
                        {formatINR(p.discountedPrice)}
                      </span>{' '}
                      <span className="line-through text-slate-400 text-[11px]">
                        {formatINR(p.price)}
                      </span>
                    </div>
                  ) : (
                    <span className="font-bold text-slate-800">{formatINR(p.price)}</span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <div className="font-semibold text-slate-800">{p.stockQuantity} units</div>
                  {p.variants && p.variants.length > 0 && (
                    <div className="text-[10px] text-slate-400">
                      {p.variants.map((v) => v.size).join(', ')}
                    </div>
                  )}
                </td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleToggleAvail(p)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      p.isAvailable
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {p.isAvailable ? 'Visible' : 'Hidden'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Product Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base text-slate-900">
                {editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={form.handleSubmit(onSave)} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Product Name *</label>
                  <input
                    {...form.register('name')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                  {form.formState.errors.name && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Brand</label>
                  <input
                    {...form.register('brand')}
                    placeholder="e.g. Aashirvaad, Amul"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    {...form.register('categoryId')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={2}
                  {...form.register('description')}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
                {form.formState.errors.description && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {form.formState.errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    step="1"
                    {...form.register('price')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Offer Price (₹)
                  </label>
                  <input
                    type="number"
                    step="1"
                    placeholder="Optional"
                    {...form.register('discountedPrice')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit *</label>
                  <select
                    {...form.register('unit')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold capitalize"
                  >
                    {ProductUnitEnum.options.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Stock Qty *</label>
                  <input
                    type="number"
                    {...form.register('stockQuantity')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {form.formState.errors.discountedPrice && (
                <p className="text-[11px] text-rose-600">
                  {form.formState.errors.discountedPrice.message}
                </p>
              )}

              {/* Pack Size Variants Section */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Pack Sizes / Variants ({fields.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      append({ size: '1 kg', price: 100, discountedPrice: null, stockQuantity: 20 })
                    }
                    className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold hover:bg-emerald-200"
                  >
                    + Add Size
                  </button>
                </div>
                {fields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      {...form.register(`variants.${index}.size`)}
                      placeholder="Size (e.g. 500 g)"
                      className="col-span-4 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="number"
                      {...form.register(`variants.${index}.price`)}
                      placeholder="MRP ₹"
                      className="col-span-3 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="number"
                      {...form.register(`variants.${index}.discountedPrice`)}
                      placeholder="Offer ₹"
                      className="col-span-2 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="number"
                      {...form.register(`variants.${index}.stockQuantity`)}
                      placeholder="Stock"
                      className="col-span-2 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <ImageUploadField
                label="Product Image *"
                value={form.watch('imageUrl')}
                onChange={(url) => form.setValue('imageUrl', url, { shouldValidate: true })}
                error={form.formState.errors.imageUrl?.message}
              />

              <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-semibold text-slate-700">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input type="checkbox" {...form.register('isAvailable')} className="w-4 h-4 text-emerald-600 rounded" />
                  <span>Available in Store</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input type="checkbox" {...form.register('isFeatured')} className="w-4 h-4 text-emerald-600 rounded" />
                  <span>Featured Product</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input type="checkbox" {...form.register('isNewArrival')} className="w-4 h-4 text-emerald-600 rounded" />
                  <span>New Arrival Badge</span>
                </label>
              </div>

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
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-extrabold text-base text-slate-900">Confirm Product Deletion</h3>
            <p className="text-xs text-slate-500">
              Delete <strong>"{deleteTarget.name}"</strong> permanently from retail catalog?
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
