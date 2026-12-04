import {
  AdminLoginInput,
  AdminProfileUpdateInput,
  AuthResponse,
  AdminUser,
  Category,
  CategoryInput,
  Product,
  ProductInput,
  StockUpdateInput,
  Offer,
  OfferInput,
  HomepageSettings,
  CompanyInfoSettings,
  NotificationItem,
  CreateNotificationInput,
  UpdateNotificationInput,
  CustomerPreferences,
  MarkReadBatchInput,
  PushSubscriptionInput,
  AdminOverviewStats,
  ImageFileMetaSchema,
  Order,
  OrderCartItemInput,
  PlaceOrderInput,
  OrderStatus,
  OrderItem
} from '@supermarket/shared';

const BASE_URL = '/api';
const TOKEN_KEY = 'retailmedium_admin_token';

/** Appends a cache-busting version param to bundled category PNG URLs so browsers load updated HD assets. */
export function resolveCategoryImageUrl(url: string): string {
  if (url && url.startsWith('/uploads/categories/') && !url.includes('?')) {
    return `${url}?v=hd2`;
  }
  return url;
}

export function getStoredAdminToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
}

export function setStoredAdminToken(token: string, rememberMe = false): void {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
  if (rememberMe) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearStoredAdminToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

function getAdminHeaders(): Record<string, string> {
  const token = getStoredAdminToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const api = {
  // ==========================================
  // ADMIN AUTHENTICATION & PROFILE
  // ==========================================
  async adminLogin(input: AdminLoginInput): Promise<AuthResponse> {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Admin login failed');
      err.details = data.details;
      throw err;
    }
    return data;
  },

  async getAdminMe(): Promise<{ admin: AdminUser }> {
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: { ...getAdminHeaders() }
    });
    if (!res.ok) throw new Error('Admin session expired');
    return res.json();
  },

  async updateAdminProfile(input: AdminProfileUpdateInput): Promise<{ admin: AdminUser; token: string }> {
    const res = await fetch(`${BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to update profile');
      err.details = data.details;
      throw err;
    }
    return data;
  },

  async adminLogout(): Promise<void> {
    try {
      await fetch(`${BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { ...getAdminHeaders() }
      });
    } catch {
      // ignore network failures during logout
    }
  },

  // ==========================================
  // CATEGORIES (Public Read + Admin CRUD)
  // ==========================================
  async getCategories(options: { includeDisabled?: boolean } = {}): Promise<Category[]> {
    const qs = options.includeDisabled ? '?includeDisabled=true' : '';
    const res = await fetch(`${BASE_URL}/categories${qs}`);
    if (!res.ok) throw new Error('Failed to load categories');
    const data = await res.json();
    return data.categories || [];
  },

  async createCategory(input: CategoryInput): Promise<Category> {
    const res = await fetch(`${BASE_URL}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to create category');
      err.details = data.details;
      throw err;
    }
    return data.category;
  },

  async updateCategory(id: string, input: CategoryInput): Promise<Category> {
    const res = await fetch(`${BASE_URL}/categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to update category');
      err.details = data.details;
      throw err;
    }
    return data.category;
  },

  async toggleCategoryStatus(id: string): Promise<Category> {
    const res = await fetch(`${BASE_URL}/categories/${id}/status`, {
      method: 'PATCH',
      headers: { ...getAdminHeaders() }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to toggle category status');
    return data.category;
  },

  async deleteCategory(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/categories/${id}`, {
      method: 'DELETE',
      headers: { ...getAdminHeaders() }
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to delete category');
    }
  },

  // ==========================================
  // PRODUCTS & INVENTORY (Public Read + Admin CRUD)
  // ==========================================
  async getProducts(params: Record<string, any> = {}): Promise<Product[]> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        query.append(k, String(v));
      }
    });
    const res = await fetch(`${BASE_URL}/products?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to load products');
    const data = await res.json();
    return data.products || [];
  },

  async getProductById(id: string): Promise<Product> {
    const res = await fetch(`${BASE_URL}/products/${id}`);
    if (!res.ok) throw new Error('Product not found');
    const data = await res.json();
    return data.product;
  },

  async createProduct(input: ProductInput): Promise<Product> {
    const res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to create product');
      err.details = data.details;
      throw err;
    }
    return data.product;
  },

  async updateProduct(id: string, input: ProductInput): Promise<Product> {
    const res = await fetch(`${BASE_URL}/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to update product');
      err.details = data.details;
      throw err;
    }
    return data.product;
  },

  async updateProductStock(id: string, input: StockUpdateInput): Promise<Product> {
    const res = await fetch(`${BASE_URL}/products/${id}/stock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update stock');
    return data.product;
  },

  async toggleProductAvailability(id: string): Promise<Product> {
    const res = await fetch(`${BASE_URL}/products/${id}/availability`, {
      method: 'PATCH',
      headers: { ...getAdminHeaders() }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to toggle availability');
    return data.product;
  },

  async deleteProduct(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/products/${id}`, {
      method: 'DELETE',
      headers: { ...getAdminHeaders() }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete product');
  },

  // ==========================================
  // OFFERS & DISCOUNTS CMS
  // ==========================================
  async getOffers(options: { includeDisabled?: boolean } = {}): Promise<Offer[]> {
    const qs = options.includeDisabled ? '?includeDisabled=true' : '';
    const res = await fetch(`${BASE_URL}/offers${qs}`);
    if (!res.ok) throw new Error('Failed to load offers');
    const data = await res.json();
    return data.offers || [];
  },

  async createOffer(input: OfferInput): Promise<Offer> {
    const res = await fetch(`${BASE_URL}/offers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to create offer');
      err.details = data.details;
      throw err;
    }
    return data.offer;
  },

  async updateOffer(id: string, input: OfferInput): Promise<Offer> {
    const res = await fetch(`${BASE_URL}/offers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to update offer');
      err.details = data.details;
      throw err;
    }
    return data.offer;
  },

  async toggleOfferStatus(id: string): Promise<Offer> {
    const res = await fetch(`${BASE_URL}/offers/${id}/status`, {
      method: 'PATCH',
      headers: { ...getAdminHeaders() }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to toggle offer');
    return data.offer;
  },

  async deleteOffer(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/offers/${id}`, {
      method: 'DELETE',
      headers: { ...getAdminHeaders() }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete offer');
  },

  // ==========================================
  // SITE SETTINGS (HOMEPAGE, ABOUT & CONTACT CMS)
  // ==========================================
  async getHomepageSettings(): Promise<HomepageSettings> {
    const res = await fetch(`${BASE_URL}/settings/homepage`);
    if (!res.ok) throw new Error('Failed to load homepage settings');
    const data = await res.json();
    return data.settings;
  },

  async updateHomepageSettings(settings: HomepageSettings): Promise<HomepageSettings> {
    const res = await fetch(`${BASE_URL}/settings/homepage`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(settings)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to save homepage settings');
      err.details = data.details;
      throw err;
    }
    return data.settings;
  },

  async getCompanyInfo(): Promise<CompanyInfoSettings> {
    const res = await fetch(`${BASE_URL}/settings/company`);
    if (!res.ok) throw new Error('Failed to load company info');
    const data = await res.json();
    return data.info;
  },

  async updateCompanyInfo(info: CompanyInfoSettings): Promise<CompanyInfoSettings> {
    const res = await fetch(`${BASE_URL}/settings/company`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(info)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to save store information');
      err.details = data.details;
      throw err;
    }
    return data.info;
  },

  // ==========================================
  // IMAGE UPLOAD (Shared Client + Server Validation)
  // ==========================================
  async uploadImage(file: File): Promise<string> {
    const metaCheck = ImageFileMetaSchema.safeParse({
      mimetype: file.type,
      size: file.size
    });
    if (!metaCheck.success) {
      throw new Error(metaCheck.error.errors[0]?.message || 'Invalid image file');
    }

    const formData = new FormData();
    formData.append('image', file);

    const res = await fetch(`${BASE_URL}/upload`, {
      method: 'POST',
      headers: { ...getAdminHeaders() },
      body: formData
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Image upload failed');
    }
    return data.imageUrl;
  },

  // ==========================================
  // NOTIFICATIONS & PREFERENCES
  // ==========================================
  async getNotifications(params: Record<string, any>): Promise<{
    items: NotificationItem[];
    total: number;
    unreadCount: number;
  }> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        query.append(k, String(v));
      }
    });
    const res = await fetch(`${BASE_URL}/notifications?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to load notifications');
    return res.json();
  },

  async getAdminStats(): Promise<
    AdminOverviewStats & { connectedCustomers: number; connectedBrowsers: number }
  > {
    const res = await fetch(`${BASE_URL}/notifications/admin-stats`, {
      headers: { ...getAdminHeaders() }
    });
    if (!res.ok) throw new Error('Failed to load admin overview stats');
    return res.json();
  },

  async sendNotification(input: CreateNotificationInput): Promise<NotificationItem> {
    const res = await fetch(`${BASE_URL}/notifications/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to send notification');
      err.details = data.details;
      throw err;
    }
    return data.notification;
  },

  async updateNotification(id: string, input: UpdateNotificationInput): Promise<NotificationItem> {
    const res = await fetch(`${BASE_URL}/notifications/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to update notification');
      err.details = data.details;
      throw err;
    }
    return data.notification;
  },

  async deleteNotification(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/notifications/${id}`, {
      method: 'DELETE',
      headers: { ...getAdminHeaders() }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete notification');
  },

  async bulkDeleteNotifications(ids: string[]): Promise<{ deletedCount: number; deletedIds: string[] }> {
    const res = await fetch(`${BASE_URL}/notifications/bulk-delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify({ ids })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to bulk delete notifications');
    return data;
  },

  async markRead(input: MarkReadBatchInput): Promise<{
    success: boolean;
    markedCount: number;
    markedIds: string[];
    unreadCount: number;
  }> {
    const res = await fetch(`${BASE_URL}/notifications/mark-read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to mark notifications read');
    return data;
  },

  async getPreferences(customerId: string): Promise<CustomerPreferences> {
    const res = await fetch(`${BASE_URL}/preferences/${customerId}`);
    if (!res.ok) throw new Error('Failed to fetch preferences');
    return res.json();
  },

  async updatePreferences(
    customerId: string,
    prefs: CustomerPreferences
  ): Promise<{ success: boolean; preferences: CustomerPreferences }> {
    const res = await fetch(`${BASE_URL}/preferences/${customerId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prefs)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to save preferences');
      err.details = data.details;
      throw err;
    }
    return data;
  },

  // Push
  async getVapidPublicKey(): Promise<string> {
    const res = await fetch(`${BASE_URL}/push/vapid-public-key`);
    const data = await res.json();
    return data.publicKey;
  },

  async registerPush(sub: PushSubscriptionInput): Promise<void> {
    const res = await fetch(`${BASE_URL}/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub)
    });
    if (!res.ok) throw new Error('Failed to register push subscription');
  },

  async getPushStatus(customerId: string): Promise<{ registered: boolean; permission: string }> {
    const res = await fetch(`${BASE_URL}/push/status/${customerId}`);
    if (!res.ok) return { registered: false, permission: 'default' };
    return res.json();
  },

  // ==========================================
  // CART STOCK VALIDATION & COD ORDERS
  // ==========================================
  async validateCart(items: OrderCartItemInput[]): Promise<{
    valid: boolean;
    errors: { productId: string; variantIndex?: number; name?: string; availableStock: number; message: string }[];
    items: OrderItem[];
    totalQuantity: number;
    mrpTotal: number;
    discountTotal: number;
    subtotal: number;
    deliveryCharge: number;
    totalAmount: number;
  }> {
    const res = await fetch(`${BASE_URL}/orders/validate-cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to validate cart');
    return data;
  },

  async placeOrder(input: PlaceOrderInput): Promise<{ success: boolean; message: string; order: Order }> {
    const res = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Failed to place order');
      err.details = data.details;
      err.stockErrors = data.stockErrors;
      throw err;
    }
    return data;
  },

  async getOrderById(orderId: string): Promise<Order> {
    const res = await fetch(`${BASE_URL}/orders/${orderId}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Order not found');
    return data.order;
  },

  async getAdminOrders(params: { status?: string; search?: string } = {}): Promise<Order[]> {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.append('status', params.status);
    if (params.search && params.search.trim()) query.append('search', params.search.trim());
    const res = await fetch(`${BASE_URL}/orders?${query.toString()}`, {
      headers: { ...getAdminHeaders() }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load orders');
    return data.orders || [];
  },

  async updateOrderStatus(orderId: string, orderStatus: OrderStatus): Promise<Order> {
    const res = await fetch(`${BASE_URL}/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
      body: JSON.stringify({ orderStatus })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update order status');
    return data.order;
  }
};
