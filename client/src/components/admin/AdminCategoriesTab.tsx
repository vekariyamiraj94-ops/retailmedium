import React, { useState, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  ArrowLeft,
  Search,
  Layers,
  LayoutGrid,
  List as ListIcon,
  Star,
  Package,
  Tag,
  CheckCircle2,
  AlertTriangle,
  Boxes
} from 'lucide-react';
import {
  Category,
  CategoryInput,
  CategoryInputSchema,
  Product,
  ProductInput,
  ProductInputSchema,
  ProductUnitEnum,
  formatINR
} from '@supermarket/shared';
import { api, resolveCategoryImageUrl } from '../../api/client';
import { ImageUploadField } from '../ImageUploadField';

interface AdminCategoriesTabProps {
  categories: Category[];
  products: Product[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

type ProductFilterMode = 'all' | 'available' | 'low_stock' | 'out_of_stock' | 'featured' | 'discounted';

export const AdminCategoriesTab: React.FC<AdminCategoriesTabProps> = ({
  categories,
  products,
  onRefresh,
  onNotice
}) => {
  // Category view state
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [catSearch, setCatSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<Category | null>(null);

  // Category-scoped Product management state
  const [prodSearch, setProdSearch] = useState('');
  const [prodFilter, setProdFilter] = useState<ProductFilterMode>('all');
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteProductTarget, setDeleteProductTarget] = useState<Product | null>(null);
  const [discountPctInput, setDiscountPctInput] = useState<string>('0');
  const [sellingPriceInput, setSellingPriceInput] = useState<string>('');
  const [savingProduct, setSavingProduct] = useState(false);

  // Per-product inventory modal inside Category Management
  const [inventoryTarget, setInventoryTarget] = useState<Product | null>(null);
  const [addStockInput, setAddStockInput] = useState<string>('10');
  const [exactStockInput, setExactStockInput] = useState<string>('0');
  const [savingStock, setSavingStock] = useState(false);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) || null,
    [categories, selectedCategoryId]
  );

  // Category Form
  const catForm = useForm<CategoryInput>({
    resolver: zodResolver(CategoryInputSchema),
    defaultValues: {
      name: '',
      description: '',
      icon: '🛒',
      imageUrl: '',
      isEnabled: true,
      displayOrder: categories.length + 1
    }
  });

  // Product Form (Shared Zod schema)
  const prodForm = useForm<ProductInput>({
    resolver: zodResolver(ProductInputSchema),
    defaultValues: {
      name: '',
      brand: 'Retailmedium Fresh',
      categoryId: '',
      description: '',
      price: 100,
      discountedPrice: null,
      unit: 'packet',
      packSize: '1 pack',
      stockQuantity: 25,
      soldQuantity: 0,
      isAvailable: true,
      isFeatured: false,
      isNewArrival: true,
      variants: [],
      imageUrl: ''
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: prodForm.control,
    name: 'variants'
  });

  // ==========================================
  // CATEGORY ACTIONS
  // ==========================================
  const openAddCategory = () => {
    setEditingCategory(null);
    catForm.reset({
      name: '',
      description: '',
      icon: '🛒',
      imageUrl: '',
      isEnabled: true,
      displayOrder: categories.length + 1
    });
    setCatModalOpen(true);
  };

  const openEditCategory = (e: React.MouseEvent, cat: Category) => {
    e.stopPropagation();
    setEditingCategory(cat);
    catForm.reset({
      name: cat.name,
      description: cat.description,
      icon: cat.icon,
      imageUrl: cat.imageUrl,
      isEnabled: cat.isEnabled !== false,
      displayOrder: cat.displayOrder ?? 99
    });
    setCatModalOpen(true);
  };

  const onSaveCategory = async (data: CategoryInput) => {
    try {
      if (editingCategory) {
        await api.updateCategory(editingCategory.id, data);
        onNotice('success', `Category "${data.name}" updated.`);
      } else {
        await api.createCategory(data);
        onNotice('success', `Category "${data.name}" created.`);
      }
      setCatModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to save category');
    }
  };

  const handleToggleCategoryStatus = async (e: React.MouseEvent, cat: Category) => {
    e.stopPropagation();
    try {
      const updated = await api.toggleCategoryStatus(cat.id);
      await onRefresh();
      onNotice(
        'success',
        `Category "${updated.name}" is now ${updated.isEnabled ? 'Enabled' : 'Disabled'}.`
      );
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to toggle category status');
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deleteCategoryTarget) return;
    try {
      await api.deleteCategory(deleteCategoryTarget.id);
      onNotice('success', `Category "${deleteCategoryTarget.name}" deleted.`);
      if (selectedCategoryId === deleteCategoryTarget.id) {
        setSelectedCategoryId(null);
      }
      setDeleteCategoryTarget(null);
      await onRefresh();
    } catch (err: any) {
      onNotice('error', err.message);
      setDeleteCategoryTarget(null);
    }
  };

  // ==========================================
  // PRODUCT ACTIONS INSIDE SELECTED CATEGORY
  // ==========================================
  const syncPricingFromSelling = (mrpVal: number, sellingStr: string) => {
    setSellingPriceInput(sellingStr);
    const selling = Number(sellingStr);
    if (!sellingStr || Number.isNaN(selling) || selling >= mrpVal || mrpVal <= 0) {
      prodForm.setValue('discountedPrice', null, { shouldValidate: true });
      setDiscountPctInput('0');
    } else {
      prodForm.setValue('discountedPrice', selling, { shouldValidate: true });
      const pct = Math.max(0, Math.round(((mrpVal - selling) / mrpVal) * 100));
      setDiscountPctInput(String(pct));
    }
  };

  const syncPricingFromDiscount = (mrpVal: number, pctStr: string) => {
    setDiscountPctInput(pctStr);
    const pct = Number(pctStr);
    if (!pctStr || Number.isNaN(pct) || pct <= 0 || mrpVal <= 0) {
      prodForm.setValue('discountedPrice', null, { shouldValidate: true });
      setSellingPriceInput(String(mrpVal));
    } else {
      const clamped = Math.min(95, Math.max(0, pct));
      const computedSelling = Math.max(1, Math.round(mrpVal * (1 - clamped / 100)));
      const finalSelling = computedSelling < mrpVal ? computedSelling : null;
      prodForm.setValue('discountedPrice', finalSelling, { shouldValidate: true });
      setSellingPriceInput(String(finalSelling ?? mrpVal));
    }
  };

  const openAddProduct = () => {
    const defaultMrp = 100;
    setEditingProduct(null);
    prodForm.reset({
      name: '',
      brand: '',
      categoryId: selectedCategory?.id || categories[0]?.id || '',
      description: '',
      price: defaultMrp,
      discountedPrice: null,
      unit: 'packet',
      packSize: '500 g',
      stockQuantity: 25,
      soldQuantity: 0,
      isAvailable: true,
      isFeatured: false,
      isNewArrival: true,
      variants: [],
      imageUrl: ''
    });
    setSellingPriceInput(String(defaultMrp));
    setDiscountPctInput('0');
    setProdModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    const mrp = p.price;
    const selling = p.discountedPrice && p.discountedPrice < mrp ? p.discountedPrice : mrp;
    const pct = selling < mrp ? Math.round(((mrp - selling) / mrp) * 100) : 0;

    prodForm.reset({
      name: p.name,
      brand: p.brand || 'Retailmedium Fresh',
      categoryId: p.categoryId,
      description: p.description,
      price: mrp,
      discountedPrice: p.discountedPrice,
      unit: p.unit,
      packSize: p.packSize || p.variants?.[0]?.size || `1 ${p.unit}`,
      stockQuantity: p.stockQuantity,
      soldQuantity: p.soldQuantity ?? 0,
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
      isNewArrival: !!p.isNewArrival,
      variants: p.variants || [],
      imageUrl: p.imageUrl
    });
    setSellingPriceInput(String(selling));
    setDiscountPctInput(String(pct));
    setProdModalOpen(true);
  };

  const onSaveProduct = async (data: ProductInput) => {
    try {
      setSavingProduct(true);
      const mrp = Number(data.price);
      const selling = Number(sellingPriceInput);
      const normalizedDiscounted =
        !Number.isNaN(selling) && selling > 0 && selling < mrp ? selling : null;

      const payload: ProductInput = {
        ...data,
        brand: data.brand?.trim() || 'Retailmedium Fresh',
        packSize: data.packSize?.trim() || `1 ${data.unit}`,
        discountedPrice: normalizedDiscounted
      };

      if (editingProduct) {
        await api.updateProduct(editingProduct.id, payload);
        onNotice('success', `Product "${payload.name}" updated across dashboard & storefront.`);
      } else {
        await api.createProduct(payload);
        onNotice('success', `Product "${payload.name}" added to ${selectedCategory?.name || 'catalog'}.`);
      }
      setProdModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to save product');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductAvailability = async (p: Product) => {
    try {
      const updated = await api.toggleProductAvailability(p.id);
      await onRefresh();
      onNotice(
        'success',
        `"${updated.name}" is now ${updated.isAvailable ? 'Available' : 'Hidden'} on storefront.`
      );
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to toggle availability');
    }
  };

  const handleToggleFeatured = async (p: Product) => {
    try {
      const updated = await api.updateProduct(p.id, {
        name: p.name,
        brand: p.brand || 'Retailmedium Fresh',
        categoryId: p.categoryId,
        description: p.description,
        price: p.price,
        discountedPrice: p.discountedPrice,
        unit: p.unit,
        packSize: p.packSize || p.variants?.[0]?.size || `1 ${p.unit}`,
        stockQuantity: p.stockQuantity,
        soldQuantity: p.soldQuantity ?? 0,
        isAvailable: p.isAvailable,
        isFeatured: !p.isFeatured,
        isNewArrival: !!p.isNewArrival,
        variants: p.variants || [],
        imageUrl: p.imageUrl
      });
      await onRefresh();
      onNotice(
        'success',
        `"${updated.name}" ${updated.isFeatured ? 'marked as Featured' : 'removed from Featured'}.`
      );
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to update featured flag');
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!deleteProductTarget) return;
    try {
      await api.deleteProduct(deleteProductTarget.id);
      onNotice('success', `Deleted "${deleteProductTarget.name}" from catalog & customer website.`);
      setDeleteProductTarget(null);
      await onRefresh();
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to delete product');
    }
  };

  const openInventoryModal = (p: Product) => {
    setInventoryTarget(p);
    setAddStockInput('10');
    setExactStockInput(String(p.stockQuantity));
  };

  const handleInventorySave = async (nextQty: number) => {
    if (!inventoryTarget) return;
    const clamped = Math.max(0, Math.floor(nextQty));
    try {
      setSavingStock(true);
      const updated = await api.updateProductStock(inventoryTarget.id, {
        stockQuantity: clamped
      });
      setInventoryTarget(updated);
      setExactStockInput(String(updated.stockQuantity));
      await onRefresh();
      onNotice(
        'success',
        `Inventory updated for "${updated.name}": ${updated.stockQuantity} available.`
      );
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to update stock');
    } finally {
      setSavingStock(false);
    }
  };

  // Filtered categories list
  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [categories, catSearch]);

  // Products inside the selected category
  const categoryProducts = useMemo(() => {
    if (!selectedCategory) return [];
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (p.categoryId !== selectedCategory.id) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q) ||
          (p.packSize || '').toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (prodFilter === 'available') return p.isAvailable && p.stockQuantity > 0;
      if (prodFilter === 'low_stock') return p.isAvailable && p.stockQuantity > 0 && p.stockQuantity <= 10;
      if (prodFilter === 'out_of_stock') return !p.isAvailable || p.stockQuantity === 0;
      if (prodFilter === 'featured') return p.isFeatured;
      if (prodFilter === 'discounted') return p.discountedPrice !== null && p.discountedPrice < p.price;
      return true;
    });
  }, [products, selectedCategory, prodSearch, prodFilter]);

  const categorySummary = useMemo(() => {
    if (!selectedCategory) return { total: 0, totalStock: 0, lowStock: 0, outOfStock: 0 };
    const list = products.filter((p) => p.categoryId === selectedCategory.id);
    return {
      total: list.length,
      totalStock: list.reduce((s, p) => s + p.stockQuantity, 0),
      lowStock: list.filter((p) => p.isAvailable && p.stockQuantity > 0 && p.stockQuantity <= 10).length,
      outOfStock: list.filter((p) => !p.isAvailable || p.stockQuantity === 0).length
    };
  }, [products, selectedCategory]);

  const watchedMrp = Number(prodForm.watch('price')) || 0;

  return (
    <div className="space-y-6">
      {!selectedCategory ? (
        /* =========================================================
           VIEW 1: ALL 18 CATEGORIES GRID / LIST WITH IMAGES
        ========================================================= */
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                Category Management
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any of the {categories.length} supermarket categories below to manage its products, pricing (₹), and stock.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddCategory}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 self-start cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>

          {/* Search & View Switcher */}
          <div className="bg-white rounded-2xl border border-emerald-100 p-3.5 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                placeholder="Search any of the 18 categories..."
                className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl self-end sm:self-auto">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1 cursor-pointer ${
                  viewMode === 'grid' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1 cursor-pointer ${
                  viewMode === 'list' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                <ListIcon className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
            </div>
          </div>

          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCategories.map((cat) => {
                const catProds = products.filter((p) => p.categoryId === cat.id);
                const totalUnits = catProds.reduce((s, p) => s + p.stockQuantity, 0);
                return (
                  <div
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategoryId(cat.id);
                      setProdSearch('');
                      setProdFilter('all');
                    }}
                    className="group bg-white rounded-3xl border border-emerald-100 p-4 shadow-xs hover:shadow-lg hover:border-emerald-300 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between space-y-3"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-20 h-20 rounded-2xl bg-[#F4F8FC] border border-slate-100 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={resolveCategoryImageUrl(cat.imageUrl)}
                          alt={cat.name}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
                            #{cat.displayOrder}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleToggleCategoryStatus(e, cat)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                              cat.isEnabled !== false
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {cat.isEnabled !== false ? 'Enabled' : 'Disabled'}
                          </button>
                        </div>
                        <h2 className="font-extrabold text-sm text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-1">
                          {cat.name}
                        </h2>
                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {cat.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-700 flex items-center space-x-1.5">
                        <Package className="w-3.5 h-3.5" />
                        <span>
                          {cat.productCount ?? catProds.length} Products · {totalUnits} Units
                        </span>
                      </span>

                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={(e) => openEditCategory(e, cat)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50"
                          title="Edit Category"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteCategoryTarget(cat);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Delete Category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-emerald-100 shadow-xs overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-emerald-50/60 border-b border-emerald-100 text-slate-600 font-bold uppercase text-[10px]">
                    <th className="py-3 px-4">Order & Category</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Products</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCategories.map((cat) => (
                    <tr
                      key={cat.id}
                      onClick={() => {
                        setSelectedCategoryId(cat.id);
                        setProdSearch('');
                        setProdFilter('all');
                      }}
                      className="hover:bg-emerald-50/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-3">
                          <img
                            src={resolveCategoryImageUrl(cat.imageUrl)}
                            alt={cat.name}
                            className="w-11 h-11 rounded-xl object-contain bg-[#F4F8FC] border border-slate-100 p-1"
                          />
                          <div>
                            <div className="font-extrabold text-slate-900">
                              #{cat.displayOrder} {cat.name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-500 max-w-xs truncate">
                        {cat.description}
                      </td>
                      <td className="py-3 px-4 font-bold text-emerald-700">
                        {cat.productCount || 0} SKUs
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={(e) => handleToggleCategoryStatus(e, cat)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            cat.isEnabled !== false
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {cat.isEnabled !== false ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => openEditCategory(e, cat)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteCategoryTarget(cat);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        /* =========================================================
           VIEW 2: DEDICATED CATEGORY PRODUCT MANAGEMENT VIEW
        ========================================================= */
        <>
          <div className="bg-white rounded-3xl border border-emerald-100 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to All Categories</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Switch category"
                  value={selectedCategory.id}
                  onChange={(e) => {
                    setSelectedCategoryId(e.target.value);
                    setProdSearch('');
                    setProdFilter('all');
                  }}
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.displayOrder} {c.name} ({c.productCount || 0})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={openAddProduct}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2 border-t border-slate-100">
              <div className="w-20 h-20 rounded-2xl bg-[#F4F8FC] border border-slate-100 p-2 flex items-center justify-center shrink-0">
                <img
                  src={resolveCategoryImageUrl(selectedCategory.imageUrl)}
                  alt={selectedCategory.name}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                    {selectedCategory.name}
                  </h1>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      selectedCategory.isEnabled !== false
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {selectedCategory.isEnabled !== false ? 'Visible on Storefront' : 'Hidden'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{selectedCategory.description}</p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-bold">
                  <span className="text-emerald-700">{categorySummary.total} Products</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-700">{categorySummary.totalStock} Stock Units</span>
                  {categorySummary.lowStock > 0 && (
                    <>
                      <span className="text-slate-400">·</span>
                      <span className="text-amber-600">{categorySummary.lowStock} Low Stock</span>
                    </>
                  )}
                  {categorySummary.outOfStock > 0 && (
                    <>
                      <span className="text-slate-400">·</span>
                      <span className="text-rose-600">{categorySummary.outOfStock} Out of Stock</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Search & Category-Specific Filtering Toolbar */}
          <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-xs flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder={`Search products in ${selectedCategory.name}...`}
                className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'available', label: 'Available' },
                  { id: 'low_stock', label: 'Low Stock' },
                  { id: 'out_of_stock', label: 'Out of Stock' },
                  { id: 'featured', label: 'Featured' },
                  { id: 'discounted', label: 'On Offer' }
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setProdFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                    prodFilter === f.id
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Products Table */}
          {categoryProducts.length > 0 ? (
            <div className="bg-white rounded-3xl border border-emerald-100 shadow-xs overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-emerald-50/60 border-b border-emerald-100 text-slate-600 font-bold uppercase text-[10px]">
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Pack Size</th>
                    <th className="py-3.5 px-4">MRP & Selling Price (₹)</th>
                    <th className="py-3.5 px-4">Inventory (Total / Sold / Avail)</th>
                    <th className="py-3.5 px-4">Featured</th>
                    <th className="py-3.5 px-4">Availability</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categoryProducts.map((p) => {
                    const hasDiscount =
                      p.discountedPrice !== null &&
                      p.discountedPrice !== undefined &&
                      p.discountedPrice < p.price;
                    const discountPct = hasDiscount
                      ? Math.round(((p.price - p.discountedPrice!) / p.price) * 100)
                      : 0;
                    const packLabel = p.packSize || p.variants?.[0]?.size || `1 ${p.unit}`;

                    return (
                      <tr key={p.id} className="hover:bg-emerald-50/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-slate-900 truncate max-w-[200px]">
                                {p.name}
                              </div>
                              <div className="text-[11px] text-slate-400 font-semibold">
                                {p.brand || 'Retailmedium Fresh'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-700">
                          <div>{packLabel}</div>
                          {p.variants && p.variants.length > 1 && (
                            <div className="text-[10px] text-slate-400">
                              +{p.variants.length - 1} more size(s)
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {hasDiscount ? (
                            <div className="space-y-0.5">
                              <div className="flex items-center space-x-1.5">
                                <span className="font-extrabold text-emerald-700">
                                  {formatINR(p.discountedPrice!)}
                                </span>
                                <span className="line-through text-slate-400 text-[11px]">
                                  {formatINR(p.price)}
                                </span>
                              </div>
                              <span className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-extrabold">
                                <Tag className="w-2.5 h-2.5" />
                                <span>{discountPct}% OFF</span>
                              </span>
                            </div>
                          ) : (
                            <span className="font-extrabold text-slate-900">
                              {formatINR(p.price)}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                p.stockQuantity === 0
                                  ? 'bg-rose-50 text-rose-700'
                                  : p.stockQuantity <= 10
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              Avail: {p.stockQuantity} {p.unit}
                            </span>
                            <div className="text-[10px] text-slate-500 font-semibold">
                              Total: {p.stockQuantity + (p.soldQuantity || 0)} · Sold: {p.soldQuantity || 0}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(p)}
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                              p.isFeatured
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-500 hover:bg-amber-50'
                            }`}
                          >
                            <Star className={`w-3 h-3 ${p.isFeatured ? 'fill-amber-500 text-amber-500' : ''}`} />
                            <span>{p.isFeatured ? 'Featured' : 'Standard'}</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleProductAvailability(p)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                              p.isAvailable
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {p.isAvailable ? 'Available' : 'Unavailable'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-1 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openInventoryModal(p)}
                            className="p-2 rounded-xl text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Manage Inventory"
                          >
                            <Boxes className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            className="p-2 rounded-xl text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Edit Product"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteProductTarget(p)}
                            className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-emerald-100 p-12 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Package className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900">
                No products match your search or filter in {selectedCategory.name}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Add a new product directly to this category or clear your active filter.
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProdSearch('');
                    setProdFilter('all');
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Clear Filters
                </button>
                <button
                  type="button"
                  onClick={openAddProduct}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  + Add Product
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* =========================================================
         CATEGORY ADD / EDIT MODAL
      ========================================================= */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-emerald-100 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base text-slate-900">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={catForm.handleSubmit(onSaveCategory)} className="space-y-4" noValidate>
              <div className="grid grid-cols-5 gap-3">
                <div className="col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Category Name *
                  </label>
                  <input
                    {...catForm.register('name')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                  {catForm.formState.errors.name && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {catForm.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Order</label>
                  <input
                    type="number"
                    min={1}
                    {...catForm.register('displayOrder')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Icon</label>
                  <input
                    {...catForm.register('icon')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  {...catForm.register('description')}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <ImageUploadField
                label="Category Image *"
                value={catForm.watch('imageUrl')}
                onChange={(url) => catForm.setValue('imageUrl', url, { shouldValidate: true })}
                error={catForm.formState.errors.imageUrl?.message}
              />

              <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  {...catForm.register('isEnabled')}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <span>Category Enabled on Customer Storefront</span>
              </label>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
         PRODUCT ADD / EDIT MODAL (INSIDE CATEGORY MANAGEMENT)
      ========================================================= */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-emerald-100 space-y-4 my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-extrabold text-base text-slate-900">
                  {editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add New Product'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  All prices in Indian Rupees (₹). Changes sync automatically with the customer storefront.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={prodForm.handleSubmit(onSaveProduct)} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    {...prodForm.register('name')}
                    placeholder="e.g. Amul Taaza Milk"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {prodForm.formState.errors.name && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {prodForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Brand *</label>
                  <input
                    {...prodForm.register('brand')}
                    placeholder="e.g. Amul, Tata, Britannia"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    {...prodForm.register('categoryId')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={2}
                  {...prodForm.register('description')}
                  placeholder="Describe product quality, usage, and highlights..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {prodForm.formState.errors.description && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {prodForm.formState.errors.description.message}
                  </p>
                )}
              </div>

              {/* Pricing (MRP, Selling Price, Discount %) */}
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-3">
                <div className="text-xs font-extrabold text-emerald-900">
                  Pricing & Discount (Indian Rupees ₹)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">MRP (₹) *</label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      {...prodForm.register('price', {
                        onChange: (e) => {
                          const nextMrp = Number(e.target.value) || 0;
                          const pct = Number(discountPctInput) || 0;
                          if (pct > 0 && nextMrp > 0) {
                            syncPricingFromDiscount(nextMrp, discountPctInput);
                          } else {
                            setSellingPriceInput(String(nextMrp));
                            prodForm.setValue('discountedPrice', null, { shouldValidate: true });
                          }
                        }
                      })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    {prodForm.formState.errors.price && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        {prodForm.formState.errors.price.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Selling Price (₹) *
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      value={sellingPriceInput}
                      onChange={(e) => syncPricingFromSelling(watchedMrp, e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Discount (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="95"
                      value={discountPctInput}
                      onChange={(e) => syncPricingFromDiscount(watchedMrp, e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
                {prodForm.formState.errors.discountedPrice && (
                  <p className="text-[11px] text-rose-600 font-medium">
                    {prodForm.formState.errors.discountedPrice.message}
                  </p>
                )}
              </div>

              {/* Pack Size, Unit & Stock Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pack Size *
                  </label>
                  <input
                    {...prodForm.register('packSize')}
                    placeholder="e.g. 500 g, 1 Litre, 12 Eggs"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit *</label>
                  <select
                    {...prodForm.register('unit')}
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    {...prodForm.register('stockQuantity')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {prodForm.formState.errors.stockQuantity && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {prodForm.formState.errors.stockQuantity.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Optional Multi-Size Variants */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Additional Pack Size Variants ({fields.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      append({ size: '1 kg', price: 100, discountedPrice: null, stockQuantity: 20 })
                    }
                    className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold hover:bg-emerald-200 cursor-pointer"
                  >
                    + Add Variant
                  </button>
                </div>
                {fields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      {...prodForm.register(`variants.${index}.size`)}
                      placeholder="Size (e.g. 500 g)"
                      className="col-span-4 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="number"
                      {...prodForm.register(`variants.${index}.price`)}
                      placeholder="MRP ₹"
                      className="col-span-3 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="number"
                      {...prodForm.register(`variants.${index}.discountedPrice`)}
                      placeholder="Selling ₹"
                      className="col-span-2 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="number"
                      {...prodForm.register(`variants.${index}.stockQuantity`)}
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
                value={prodForm.watch('imageUrl')}
                onChange={(url) => prodForm.setValue('imageUrl', url, { shouldValidate: true })}
                error={prodForm.formState.errors.imageUrl?.message}
                required
              />

              <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-semibold text-slate-700">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    {...prodForm.register('isAvailable')}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <span>Available in Store</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    {...prodForm.register('isFeatured')}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <span>Mark as Featured Product</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    {...prodForm.register('isNewArrival')}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <span>New Arrival Badge</span>
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {savingProduct
                      ? 'Saving...'
                      : editingProduct
                        ? 'Save Product Changes'
                        : 'Create Product'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
         CONFIRM DELETE CATEGORY DIALOG
      ========================================================= */}
      {deleteCategoryTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-2 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-extrabold text-base text-slate-900">Confirm Category Deletion</h3>
            </div>
            <p className="text-xs text-slate-500">
              Attempt to delete <strong>"{deleteCategoryTarget.name}"</strong>? (Non-empty categories
              containing products cannot be deleted.)
            </p>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setDeleteCategoryTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCategory}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
         PRODUCT INVENTORY MODAL (INSIDE CATEGORY MANAGEMENT)
      ========================================================= */}
      {inventoryTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-emerald-100 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Product Inventory: {inventoryTarget.name}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {inventoryTarget.brand} · {inventoryTarget.packSize || inventoryTarget.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInventoryTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Total / Sold / Available Summary */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Total Stock</div>
                <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                  {inventoryTarget.stockQuantity + (inventoryTarget.soldQuantity || 0)}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                <div className="text-[10px] font-bold text-amber-700 uppercase">Sold</div>
                <div className="text-lg font-extrabold text-amber-800 mt-0.5">
                  {inventoryTarget.soldQuantity || 0}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div className="text-[10px] font-bold text-emerald-700 uppercase">Available</div>
                <div className="text-lg font-extrabold text-emerald-700 mt-0.5">
                  {inventoryTarget.stockQuantity}
                </div>
              </div>
            </div>

            {/* Add Stock */}
            <div className="space-y-2 p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
              <div className="text-xs font-extrabold text-slate-800">Add Stock Units</div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={addStockInput}
                  onChange={(e) => setAddStockInput(e.target.value)}
                  className="w-24 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-bold"
                />
                <button
                  type="button"
                  disabled={savingStock}
                  onClick={() =>
                    handleInventorySave(
                      inventoryTarget.stockQuantity + Math.max(0, Number(addStockInput) || 0)
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  + Add Stock
                </button>
                {[5, 10, 25].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={savingStock}
                    onClick={() => handleInventorySave(inventoryTarget.stockQuantity + n)}
                    className="px-2.5 py-2 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
                  >
                    +{n}
                  </button>
                ))}
              </div>
            </div>

            {/* Update Exact Stock */}
            <div className="space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-extrabold text-slate-800">
                Update Available Stock Quantity
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={exactStockInput}
                  onChange={(e) => setExactStockInput(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-bold"
                />
                <button
                  type="button"
                  disabled={savingStock}
                  onClick={() => handleInventorySave(Number(exactStockInput) || 0)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Update Stock
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
         CONFIRM DELETE PRODUCT DIALOG
      ========================================================= */}
      {deleteProductTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-2 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-extrabold text-base text-slate-900">Confirm Product Deletion</h3>
            </div>
            <p className="text-xs text-slate-500">
              Are you sure you want to permanently delete{' '}
              <strong>"{deleteProductTarget.name}"</strong>? It will also be removed from the
              customer website immediately.
            </p>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setDeleteProductTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProduct}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
