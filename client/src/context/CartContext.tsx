import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Product, calculateDeliveryCharge } from '@supermarket/shared';
import { api } from '../api/client';

export interface CartItem {
  productId: string;
  variantIndex?: number;
  name: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  packSize: string;
  mrp: number;
  sellingPrice: number;
  stockQuantity: number;
  isAvailable: boolean;
  unit: string;
  quantity: number;
}

interface CartActionResult {
  ok: boolean;
  message?: string;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  mrpTotal: number;
  subtotal: number;
  discountTotal: number;
  deliveryCharge: number;
  grandTotal: number;
  stockBanner: string | null;
  clearStockBanner: () => void;
  getProductQuantityInCart: (productId: string, variantIndex?: number) => number;
  addToCart: (product: Product, qty?: number, variantIndex?: number) => CartActionResult;
  updateQuantity: (productId: string, nextQty: number, variantIndex?: number) => CartActionResult;
  removeFromCart: (productId: string, variantIndex?: number) => void;
  clearCart: () => void;
  syncCartWithDatabase: () => Promise<void>;
}

const CART_STORAGE_KEY = 'retailmedium_cart_v1';

const CartContext = createContext<CartContextValue | null>(null);

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(loadStoredCart);
  const [stockBanner, setStockBanner] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const showStockAlert = useCallback((msg: string) => {
    setStockBanner(msg);
    setTimeout(() => {
      setStockBanner((cur) => (cur === msg ? null : cur));
    }, 4500);
  }, []);

  const clearStockBanner = useCallback(() => setStockBanner(null), []);

  const syncCartWithDatabase = useCallback(async () => {
    try {
      const liveProducts = await api.getProducts({ includeUnavailable: 'true' });
      const byId = new Map(liveProducts.map((p) => [p.id, p]));
      setItems((prev) => {
        if (prev.length === 0) return prev;
        let changed = false;
        const next = prev.reduce<CartItem[]>((acc, item) => {
          const live = byId.get(item.productId);
          if (!live) {
            changed = true;
            return acc;
          }
          const vIdx = typeof item.variantIndex === 'number' ? item.variantIndex : undefined;
          const variant =
            typeof vIdx === 'number' && live.variants?.[vIdx] ? live.variants[vIdx] : null;
          const mrp = variant ? variant.price : live.price;
          const discRaw = variant ? variant.discountedPrice : live.discountedPrice;
          const sellingPrice =
            discRaw !== null && discRaw !== undefined && discRaw < mrp ? discRaw : mrp;
          const packSize = variant ? variant.size : live.packSize || `1 ${live.unit}`;
          const stockQuantity = Math.max(0, Number(live.stockQuantity) || 0);

          if (
            item.name !== live.name ||
            item.imageUrl !== live.imageUrl ||
            item.mrp !== mrp ||
            item.sellingPrice !== sellingPrice ||
            item.stockQuantity !== stockQuantity ||
            item.isAvailable !== live.isAvailable ||
            item.packSize !== packSize
          ) {
            changed = true;
          }

          acc.push({
            ...item,
            variantIndex: vIdx,
            name: live.name,
            brand: live.brand || 'Retailmedium Fresh',
            categoryName: live.categoryName || item.categoryName,
            imageUrl: live.imageUrl,
            packSize,
            mrp,
            sellingPrice,
            stockQuantity,
            isAvailable: live.isAvailable,
            unit: live.unit
          });
          return acc;
        }, []);
        return changed ? next : prev;
      });
    } catch {
      // Keep cached cart if offline
    }
  }, []);

  useEffect(() => {
    syncCartWithDatabase();
  }, [syncCartWithDatabase]);

  const getProductQuantityInCart = useCallback(
    (productId: string, variantIndex?: number) => {
      const normVar = typeof variantIndex === 'number' ? variantIndex : undefined;
      if (typeof normVar === 'number') {
        const hit = items.find(
          (i) => i.productId === productId && (i.variantIndex ?? undefined) === normVar
        );
        return hit ? hit.quantity : 0;
      }
      return items
        .filter((i) => i.productId === productId)
        .reduce((s, i) => s + i.quantity, 0);
    },
    [items]
  );

  const addToCart = useCallback(
    (product: Product, qty = 1, variantIndex?: number): CartActionResult => {
      const normVar = typeof variantIndex === 'number' ? variantIndex : undefined;
      const availableStock = Math.max(0, Number(product.stockQuantity) || 0);
      if (!product.isAvailable || availableStock <= 0) {
        const msg = `"${product.name}" is currently Out of Stock.`;
        showStockAlert(msg);
        return { ok: false, message: msg };
      }

      const existingTotalForProduct = items
        .filter((i) => i.productId === product.id)
        .reduce((s, i) => s + i.quantity, 0);

      if (existingTotalForProduct + qty > availableStock) {
        const msg = `Only ${availableStock} unit${availableStock === 1 ? '' : 's'} available in stock for "${product.name}".`;
        showStockAlert(msg);
        return { ok: false, message: msg };
      }

      const activeVariant =
        typeof normVar === 'number' && product.variants?.[normVar]
          ? product.variants[normVar]
          : null;
      const mrp = activeVariant ? activeVariant.price : product.price;
      const discRaw = activeVariant ? activeVariant.discountedPrice : product.discountedPrice;
      const sellingPrice =
        discRaw !== null && discRaw !== undefined && discRaw < mrp ? discRaw : mrp;
      const packSize = activeVariant
        ? activeVariant.size
        : product.packSize || product.variants?.[0]?.size || `1 ${product.unit}`;

      setItems((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && (i.variantIndex ?? undefined) === normVar
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            variantIndex: normVar,
            quantity: next[idx].quantity + qty,
            stockQuantity: availableStock,
            isAvailable: product.isAvailable,
            mrp,
            sellingPrice
          };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            variantIndex: normVar,
            name: product.name,
            brand: product.brand || 'Retailmedium Fresh',
            categoryId: product.categoryId,
            categoryName: product.categoryName || 'Supermarket',
            imageUrl: product.imageUrl,
            packSize,
            mrp,
            sellingPrice,
            stockQuantity: availableStock,
            isAvailable: product.isAvailable,
            unit: product.unit,
            quantity: qty
          }
        ];
      });

      return { ok: true };
    },
    [items, showStockAlert]
  );

  const updateQuantity = useCallback(
    (productId: string, nextQty: number, variantIndex?: number): CartActionResult => {
      const normVar = typeof variantIndex === 'number' ? variantIndex : undefined;
      if (nextQty <= 0) {
        setItems((prev) =>
          prev.filter((i) => !(i.productId === productId && (i.variantIndex ?? undefined) === normVar))
        );
        return { ok: true };
      }

      const target = items.find(
        (i) => i.productId === productId && (i.variantIndex ?? undefined) === normVar
      );
      if (!target) return { ok: false, message: 'Item not found in cart' };

      const otherVariantQty = items
        .filter((i) => i.productId === productId && (i.variantIndex ?? undefined) !== normVar)
        .reduce((s, i) => s + i.quantity, 0);

      const availableStock = Math.max(0, Number(target.stockQuantity) || 0);
      const maxAllowed = Math.max(0, availableStock - otherVariantQty);
      if (!target.isAvailable || availableStock <= 0) {
        const msg = `"${target.name}" is Out of Stock.`;
        showStockAlert(msg);
        return { ok: false, message: msg };
      }

      if (nextQty > maxAllowed) {
        const msg = `Only ${availableStock} unit${availableStock === 1 ? '' : 's'} available in stock for "${target.name}".`;
        showStockAlert(msg);
        return { ok: false, message: msg };
      }

      setItems((prev) =>
        prev.map((i) =>
          i.productId === productId && (i.variantIndex ?? undefined) === normVar
            ? { ...i, quantity: nextQty }
            : i
        )
      );
      return { ok: true };
    },
    [items, showStockAlert]
  );

  const removeFromCart = useCallback((productId: string, variantIndex?: number) => {
    const normVar = typeof variantIndex === 'number' ? variantIndex : undefined;
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && (i.variantIndex ?? undefined) === normVar))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totals = useMemo(() => {
    const totalItems = items.reduce((s, i) => s + i.quantity, 0);
    const mrpTotal = items.reduce((s, i) => s + i.mrp * i.quantity, 0);
    const subtotal = items.reduce((s, i) => s + i.sellingPrice * i.quantity, 0);
    const discountTotal = Math.max(0, mrpTotal - subtotal);
    const deliveryCharge = calculateDeliveryCharge(subtotal);
    const grandTotal = subtotal + deliveryCharge;
    return { totalItems, mrpTotal, subtotal, discountTotal, deliveryCharge, grandTotal };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...totals,
        stockBanner,
        clearStockBanner,
        getProductQuantityInCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        syncCartWithDatabase
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
