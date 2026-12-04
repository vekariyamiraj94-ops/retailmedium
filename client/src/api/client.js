import { ImageFileMetaSchema } from '@supermarket/shared';

const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const BASE_URL = `${API_ORIGIN}/api`;
const TOKEN_KEY = 'retailmedium_admin_token';

/** Appends a cache-busting version param to bundled category PNG URLs so browsers load updated HD assets. */
export function resolveCategoryImageUrl(url) {
    if (url && url.startsWith('/uploads/categories/') && !url.includes('?')) {
        return `${url}?v=hd2`;
    }
    return url;
}

export function getStoredAdminToken() {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
}

export function setStoredAdminToken(token, rememberMe = false) {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    if (rememberMe) {
        localStorage.setItem(TOKEN_KEY, token);
    }
    else {
        sessionStorage.setItem(TOKEN_KEY, token);
    }
}

export function clearStoredAdminToken() {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
}

function getAdminHeaders() {
    const token = getStoredAdminToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export const api = {
    // ==========================================
    // ADMIN AUTHENTICATION & PROFILE
    // ==========================================
    async adminLogin(input) {
        const res = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Admin login failed');
            err.details = data.details;
            throw err;
        }
        return data;
    },
    
    async getAdminMe() {
        const res = await fetch(`${BASE_URL}/auth/me`, {
            headers: { ...getAdminHeaders() }
        });
        if (!res.ok)
            throw new Error('Admin session expired');
        return res.json();
    },
    
    async updateAdminProfile(input) {
        const res = await fetch(`${BASE_URL}/auth/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to update profile');
            err.details = data.details;
            throw err;
        }
        return data;
    },
    
    async adminLogout() {
        try {
            await fetch(`${BASE_URL}/auth/logout`, {
                method: 'POST',
                headers: { ...getAdminHeaders() }
            });
        }
        catch {
            // ignore network failures during logout
        }
    },
    
    // ==========================================
    // CATEGORIES (Public Read + Admin CRUD)
    // ==========================================
    async getCategories(options = {}) {
        const qs = options.includeDisabled ? '?includeDisabled=true' : '';
        const res = await fetch(`${BASE_URL}/categories${qs}`);
        if (!res.ok)
            throw new Error('Failed to load categories');
        const data = await res.json();
        return data.categories || [];
    },
    
    async createCategory(input) {
        const res = await fetch(`${BASE_URL}/categories`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to create category');
            err.details = data.details;
            throw err;
        }
        return data.category;
    },
    
    async updateCategory(id, input) {
        const res = await fetch(`${BASE_URL}/categories/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to update category');
            err.details = data.details;
            throw err;
        }
        return data.category;
    },
    
    async toggleCategoryStatus(id) {
        const res = await fetch(`${BASE_URL}/categories/${id}/status`, {
            method: 'PATCH',
            headers: { ...getAdminHeaders() }
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to toggle category status');
        return data.category;
    },
    
    async deleteCategory(id) {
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
    async getProducts(params = {}) {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                query.append(k, String(v));
            }
        });
        const res = await fetch(`${BASE_URL}/products?${query.toString()}`);
        if (!res.ok)
            throw new Error('Failed to load products');
        const data = await res.json();
        return data.products || [];
    },
    
    async getProductById(id) {
        const res = await fetch(`${BASE_URL}/products/${id}`);
        if (!res.ok)
            throw new Error('Product not found');
        const data = await res.json();
        return data.product;
    },
    
    async createProduct(input) {
        const res = await fetch(`${BASE_URL}/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to create product');
            err.details = data.details;
            throw err;
        }
        return data.product;
    },
    
    async updateProduct(id, input) {
        const res = await fetch(`${BASE_URL}/products/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to update product');
            err.details = data.details;
            throw err;
        }
        return data.product;
    },
    
    async updateProductStock(id, input) {
        const res = await fetch(`${BASE_URL}/products/${id}/stock`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to update stock');
        return data.product;
    },
    
    async toggleProductAvailability(id) {
        const res = await fetch(`${BASE_URL}/products/${id}/availability`, {
            method: 'PATCH',
            headers: { ...getAdminHeaders() }
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to toggle availability');
        return data.product;
    },
    
    async deleteProduct(id) {
        const res = await fetch(`${BASE_URL}/products/${id}`, {
            method: 'DELETE',
            headers: { ...getAdminHeaders() }
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to delete product');
    },
    
    // ==========================================
    // OFFERS & DISCOUNTS CMS
    // ==========================================
    async getOffers(options = {}) {
        const qs = options.includeDisabled ? '?includeDisabled=true' : '';
        const res = await fetch(`${BASE_URL}/offers${qs}`);
        if (!res.ok)
            throw new Error('Failed to load offers');
        const data = await res.json();
        return data.offers || [];
    },
    
    async createOffer(input) {
        const res = await fetch(`${BASE_URL}/offers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to create offer');
            err.details = data.details;
            throw err;
        }
        return data.offer;
    },
    
    async updateOffer(id, input) {
        const res = await fetch(`${BASE_URL}/offers/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to update offer');
            err.details = data.details;
            throw err;
        }
        return data.offer;
    },
    
    async toggleOfferStatus(id) {
        const res = await fetch(`${BASE_URL}/offers/${id}/status`, {
            method: 'PATCH',
            headers: { ...getAdminHeaders() }
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to toggle offer');
        return data.offer;
    },
    
    async deleteOffer(id) {
        const res = await fetch(`${BASE_URL}/offers/${id}`, {
            method: 'DELETE',
            headers: { ...getAdminHeaders() }
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to delete offer');
    },
    
    // ==========================================
    // SITE SETTINGS (HOMEPAGE, ABOUT & CONTACT CMS)
    // ==========================================
    async getHomepageSettings() {
        const res = await fetch(`${BASE_URL}/settings/homepage`);
        if (!res.ok)
            throw new Error('Failed to load homepage settings');
        const data = await res.json();
        return data.settings;
    },
    
    async updateHomepageSettings(settings) {
        const res = await fetch(`${BASE_URL}/settings/homepage`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(settings)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to save homepage settings');
            err.details = data.details;
            throw err;
        }
        return data.settings;
    },
    
    async getCompanyInfo() {
        const res = await fetch(`${BASE_URL}/settings/company`);
        if (!res.ok)
            throw new Error('Failed to load company info');
        const data = await res.json();
        return data.info;
    },
    
    async updateCompanyInfo(info) {
        const res = await fetch(`${BASE_URL}/settings/company`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(info)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to save store information');
            err.details = data.details;
            throw err;
        }
        return data.info;
    },
    
    // ==========================================
    // IMAGE UPLOAD (Shared Client + Server Validation)
    // ==========================================
    async uploadImage(file) {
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
    async getNotifications(params) {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                query.append(k, String(v));
            }
        });
        const res = await fetch(`${BASE_URL}/notifications?${query.toString()}`);
        if (!res.ok)
            throw new Error('Failed to load notifications');
        return res.json();
    },
    
    async getAdminStats() {
        const res = await fetch(`${BASE_URL}/notifications/admin-stats`, {
            headers: { ...getAdminHeaders() }
        });
        if (!res.ok)
            throw new Error('Failed to load admin overview stats');
        return res.json();
    },
    
    async sendNotification(input) {
        const res = await fetch(`${BASE_URL}/notifications/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to send notification');
            err.details = data.details;
            throw err;
        }
        return data.notification;
    },
    
    async updateNotification(id, input) {
        const res = await fetch(`${BASE_URL}/notifications/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to update notification');
            err.details = data.details;
            throw err;
        }
        return data.notification;
    },
    
    async deleteNotification(id) {
        const res = await fetch(`${BASE_URL}/notifications/${id}`, {
            method: 'DELETE',
            headers: { ...getAdminHeaders() }
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to delete notification');
    },
    
    async bulkDeleteNotifications(ids) {
        const res = await fetch(`${BASE_URL}/notifications/bulk-delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify({ ids })
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to bulk delete notifications');
        return data;
    },
    
    async markRead(input) {
        const res = await fetch(`${BASE_URL}/notifications/mark-read`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to mark notifications read');
        return data;
    },
    
    async getPreferences(customerId) {
        const res = await fetch(`${BASE_URL}/preferences/${customerId}`);
        if (!res.ok)
            throw new Error('Failed to fetch preferences');
        return res.json();
    },
    
    async updatePreferences(customerId, prefs) {
        const res = await fetch(`${BASE_URL}/preferences/${customerId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(prefs)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to save preferences');
            err.details = data.details;
            throw err;
        }
        return data;
    },
    
    // Push
    async getVapidPublicKey() {
        const res = await fetch(`${BASE_URL}/push/vapid-public-key`);
        const data = await res.json();
        return data.publicKey;
    },
    
    async registerPush(sub) {
        const res = await fetch(`${BASE_URL}/push/subscribe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(sub)
        });
        if (!res.ok)
            throw new Error('Failed to register push subscription');
    },
    
    async getPushStatus(customerId) {
        const res = await fetch(`${BASE_URL}/push/status/${customerId}`);
        if (!res.ok)
            return { registered: false, permission: 'default' };
        return res.json();
    },
    
    // ==========================================
    // CART STOCK VALIDATION & COD ORDERS
    // ==========================================
    async validateCart(items) {
        const res = await fetch(`${BASE_URL}/orders/validate-cart`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items })
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to validate cart');
        return data;
    },
    
    async placeOrder(input) {
        const res = await fetch(`${BASE_URL}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok) {
            const err = new Error(data.error || 'Failed to place order');
            err.details = data.details;
            err.stockErrors = data.stockErrors;
            throw err;
        }
        return data;
    },
    
    async getOrderById(orderId) {
        const res = await fetch(`${BASE_URL}/orders/${orderId}`);
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Order not found');
        return data.order;
    },
    
    async getAdminOrders(params = {}) {
        const query = new URLSearchParams();
        if (params.status && params.status !== 'all')
            query.append('status', params.status);
        if (params.search && params.search.trim())
            query.append('search', params.search.trim());
        const res = await fetch(`${BASE_URL}/orders?${query.toString()}`, {
            headers: { ...getAdminHeaders() }
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to load orders');
        return data.orders || [];
    },
    
    async updateOrderStatus(orderId, orderStatus) {
        const res = await fetch(`${BASE_URL}/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
            body: JSON.stringify({ orderStatus })
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.error || 'Failed to update order status');
        return data.order;
    }
};
