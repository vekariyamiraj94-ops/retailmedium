const CUSTOMER_ID_STORAGE_KEY = 'retailmedium_customer_id';

/**
 * Generates or retrieves a persistent, secure anonymous customer identifier
 * so customers can browse, receive real-time alerts, mark-as-read, and save
 * preferences without needing to create an account or log in.
 */
export function getCustomerId() {
    let existing = localStorage.getItem(CUSTOMER_ID_STORAGE_KEY);
    if (existing && existing.length >= 10) {
        return existing;
    }
    
    const randomPart = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 12)}`;
    
    const created = `cust-${randomPart}`;
    localStorage.setItem(CUSTOMER_ID_STORAGE_KEY, created);
    return created;
}
