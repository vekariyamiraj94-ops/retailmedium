import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { io as ClientIO } from 'socket.io-client';
import { server } from '../src/index.js';
import { db } from '../src/db/store.js';

let baseUrl = '';
let port = 0;

describe('End-to-End API & Real-Time Socket.IO Integration', () => {
    beforeAll(async () => {
        db.resetMemory();
        await new Promise((resolve) => {
            server.listen(0, () => {
                const addr = server.address();
                port = addr.port;
                baseUrl = `http://localhost:${port}`;
                resolve();
            });
        });
    });
    
    afterAll(async () => {
        await new Promise((resolve) => server.close(() => resolve()));
    });
    
    it('allows public customers to browse exact 18 Indian supermarket categories and 90 INR products without login', async () => {
        const catRes = await fetch(`${baseUrl}/api/categories`);
        expect(catRes.status).toBe(200);
        const catData = await catRes.json();
        expect(catData.categories.length).toBe(18);
        const names = catData.categories.map((c) => c.name);
        expect(names).toEqual([
            'Dairy, Bread & Eggs',
            'Fruits & Vegetables',
            'Cold Drinks & Juices',
            'Snacks & Munchies',
            'Breakfast & Instant Food',
            'Sweet Tooth',
            'Bakery & Biscuits',
            'Tea, Coffee & Milk Drinks',
            'Atta, Rice & Dal',
            'Masala, Oil & More',
            'Sauces & Spreads',
            'Organic & Healthy Living',
            'Baby Care',
            'Pharma & Wellness',
            'Cleaning Essentials',
            'Home & Office',
            'Personal Care',
            'Pet Care'
        ]);
        expect(names).not.toContain('Paan Corner');
        expect(names).not.toContain('Chicken, Meat & Fish');
        
        // Verify each category has its own local PNG asset on disk
        const imageUrls = catData.categories.map((c) => c.imageUrl);
        expect(new Set(imageUrls).size).toBe(18);
        for (const url of imageUrls) {
            expect(url.startsWith('/uploads/categories/')).toBe(true);
            const localPath = path.resolve(process.cwd(), url.replace(/^\/+/, ''));
            expect(fs.existsSync(localPath)).toBe(true);
        }
        
        const prodRes = await fetch(`${baseUrl}/api/products?sort=price_asc`);
        expect(prodRes.status).toBe(200);
        const prodData = await prodRes.json();
        expect(prodData.products.length).toBeGreaterThanOrEqual(89);
        const atta = prodData.products.find((p) => p.name === 'Aashirvaad Atta');
        expect(atta).toBeDefined();
        expect(atta.variants.length).toBeGreaterThanOrEqual(2);
    });
    
    it('blocks unauthorized users from accessing Admin routes including Offers and Settings', async () => {
        const res = await fetch(`${baseUrl}/api/notifications/admin-stats`);
        expect(res.status).toBe(401);
        
        const createProd = await fetch(`${baseUrl}/api/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Unauthorized Item' })
        });
        expect(createProd.status).toBe(401);
        
        const updateCms = await fetch(`${baseUrl}/api/settings/homepage`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ heroHeading: 'Unauthorized' })
        });
        expect(updateCms.status).toBe(401);
    });
    
    it('supports Admin Offers CRUD, Inventory stock updates, and CMS Homepage/Company updates', async () => {
        const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: 'admin', password: 'admin123' })
        });
        const { token } = await loginRes.json();
        
        // Create & delete offer
        const offerRes = await fetch(`${baseUrl}/api/offers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
                title: 'Monsoon Tea Deal',
                description: 'Flat 15% OFF on Tata Tea Gold & Biscuits.',
                discountPercentage: 15,
                startDate: '2026-07-01',
                expiryDate: '2026-07-31',
                productIds: ['prod-tata-tea-gold'],
                isEnabled: true
            })
        });
        expect(offerRes.status).toBe(201);
        const { offer } = await offerRes.json();
        
        const delOfferRes = await fetch(`${baseUrl}/api/offers/${offer.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
        });
        expect(delOfferRes.status).toBe(200);
        
        // Update stock via inventory endpoint
        const stockRes = await fetch(`${baseUrl}/api/products/prod-aashirvaad-atta/stock`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ stockQuantity: 88, isAvailable: true })
        });
        expect(stockRes.status).toBe(200);
        const stockData = await stockRes.json();
        expect(stockData.product.stockQuantity).toBe(88);
        
        // Public CMS read
        const hpRes = await fetch(`${baseUrl}/api/settings/homepage`);
        expect(hpRes.status).toBe(200);
        const compRes = await fetch(`${baseUrl}/api/settings/company`);
        expect(compRes.status).toBe(200);
    });
    
    it('authenticates Admin, performs Product/Category CRUD, and rejects invalid payloads', async () => {
        // 1. Bad login fails
        const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: 'admin', password: 'wrongpassword' })
        });
        expect(badLogin.status).toBe(401);
        
        // 2. Valid Admin login succeeds
        const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: 'admin@retailmedium.com', password: 'admin123' })
        });
        expect(goodLogin.status).toBe(200);
        const { token } = await goodLogin.json();
        expect(token).toBeTruthy();
        
        // 3. Server validation rejects discountedPrice >= price
        const badProd = await fetch(`${baseUrl}/api/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
                name: 'Bad Discount Product',
                categoryId: 'cat-atta-rice-dal',
                description: 'Testing server validation',
                price: 150,
                discountedPrice: 180,
                unit: 'kg',
                stockQuantity: 10,
                isAvailable: true,
                isFeatured: false,
                imageUrl: '/uploads/products/aashirvaad-atta.jpg'
            })
        });
        expect(badProd.status).toBe(400);
        
        // 4. Create -> Update -> Delete product (including packSize)
        const createRes = await fetch(`${baseUrl}/api/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
                name: 'Organic Assam Tea',
                brand: 'Tata Tea',
                categoryId: 'cat-tea-coffee-milk',
                description: 'Refreshing organic Assam leaf tea.',
                price: 295,
                discountedPrice: 249,
                unit: 'packet',
                packSize: '500 g Pouch',
                stockQuantity: 15,
                isAvailable: true,
                isFeatured: true,
                imageUrl: '/uploads/products/aashirvaad-atta.jpg'
            })
        });
        expect(createRes.status).toBe(201);
        const { product } = await createRes.json();
        expect(product.packSize).toBe('500 g Pouch');
        
        const updateRes = await fetch(`${baseUrl}/api/products/${product.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
                name: 'Organic Darjeeling Tea',
                brand: 'Tata Tea',
                categoryId: 'cat-tea-coffee-milk',
                description: 'Updated description.',
                price: 320,
                discountedPrice: 279,
                unit: 'packet',
                packSize: '250 g Tin',
                stockQuantity: 20,
                isAvailable: true,
                isFeatured: true,
                imageUrl: '/uploads/products/aashirvaad-atta.jpg'
            })
        });
        expect(updateRes.status).toBe(200);
        const updatedData = await updateRes.json();
        expect(updatedData.product.packSize).toBe('250 g Tin');
        
        // Verify Admin profile update with avatarUrl works
        const profRes = await fetch(`${baseUrl}/api/auth/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
                name: 'Store Administrator',
                username: 'admin',
                email: 'admin@retailmedium.com',
                avatarUrl: '/uploads/categories/01-dairy-bread-eggs.png'
            })
        });
        expect(profRes.status).toBe(200);
        const profData = await profRes.json();
        expect(profData.admin.avatarUrl).toBe('/uploads/categories/01-dairy-bread-eggs.png');
        
        const delRes = await fetch(`${baseUrl}/api/products/${product.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
        });
        expect(delRes.status).toBe(200);
    });
    
    it('broadcasts Admin notifications in real time to two separate customer browsers and recovers missed events on reconnect', async () => {
        const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: 'admin', password: 'admin123' })
        });
        const { token } = await loginRes.json();
        
        const browser1 = ClientIO(baseUrl, { transports: ['websocket'] });
        const browser2 = ClientIO(baseUrl, { transports: ['websocket'] });
        
        await Promise.all([
            new Promise((resolve) => {
                browser1.on('connect', () => {
                    browser1.emit('register_customer', { customerId: 'cust-e2e-1' });
                });
                browser1.on('customer_registered', () => resolve());
            }),
            new Promise((resolve) => {
                browser2.on('connect', () => {
                    browser2.emit('register_customer', { customerId: 'cust-e2e-2' });
                });
                browser2.on('customer_registered', () => resolve());
            })
        ]);
        
        const received1 = new Promise((resolve) => browser1.once('new_notification', resolve));
        const received2 = new Promise((resolve) => browser2.once('new_notification', resolve));
        
        const sendRes = await fetch(`${baseUrl}/api/notifications/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
                title: 'Live E2E Flash Sale!',
                message: 'Fresh berries 50% off for the next hour.',
                type: 'discount',
                targetAudience: 'all_customers',
                priority: 'urgent',
                channels: { inApp: true, email: false, push: false }
            })
        });
        expect(sendRes.status).toBe(201);
        
        const [notif1, notif2] = await Promise.all([received1, received2]);
        expect(notif1.title).toBe('Live E2E Flash Sale!');
        expect(notif2.title).toBe('Live E2E Flash Sale!');
        
        // Test reconnection catchup on browser1
        const disconnectSyncTime = new Date(Date.now() - 10).toISOString();
        browser1.disconnect();
        
        await fetch(`${baseUrl}/api/notifications/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
                title: 'Offline Missed Deal!',
                message: 'Sent while browser1 was offline.',
                type: 'special_offer',
                targetAudience: 'all_customers',
                priority: 'important',
                channels: { inApp: true, email: false, push: false }
            })
        });
        
        const catchupPromise = new Promise((resolve) => browser1.once('sync_catchup', resolve));
        browser1.connect();
        browser1.once('connect', () => {
            browser1.emit('register_customer', {
                customerId: 'cust-e2e-1',
                lastSyncTimestamp: disconnectSyncTime
            });
        });
        
        const catchupData = await catchupPromise;
        expect(catchupData.missedCount).toBeGreaterThanOrEqual(1);
        expect(catchupData.notifications.some((n) => n.title === 'Offline Missed Deal!')).toBe(true);
        
        // Test Admin edit, individual delete, and bulk delete with Socket.IO sync & persistence check
        const sentNotif = await sendRes.json();
        const editRes = await fetch(`${baseUrl}/api/notifications/${sentNotif.notification.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
                title: 'Updated E2E Flash Sale!',
                message: 'Fresh berries 60% off right now.',
                type: 'discount',
                priority: 'urgent'
            })
        });
        expect(editRes.status).toBe(200);
        
        const deletedEventPromise = new Promise((resolve) => browser2.once('notifications_deleted', resolve));
        const delSingleRes = await fetch(`${baseUrl}/api/notifications/${sentNotif.notification.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
        });
        expect(delSingleRes.status).toBe(200);
        const deletedPayload = await deletedEventPromise;
        expect(deletedPayload.deletedIds).toContain(sentNotif.notification.id);
        
        // Bulk delete remaining catchup notification
        const allList = await (await fetch(`${baseUrl}/api/notifications`)).json();
        const offlineItem = allList.items.find((n) => n.title === 'Offline Missed Deal!');
        expect(offlineItem).toBeDefined();
        
        const bulkDelRes = await fetch(`${baseUrl}/api/notifications/bulk-delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ ids: [offlineItem.id] })
        });
        expect(bulkDelRes.status).toBe(200);
        
        const afterRefresh = await (await fetch(`${baseUrl}/api/notifications`)).json();
        expect(afterRefresh.items.some((n) => n.id === sentNotif.notification.id)).toBe(false);
        expect(afterRefresh.items.some((n) => n.id === offlineItem.id)).toBe(false);
        
        browser1.disconnect();
        browser2.disconnect();
    });
    
    it('enforces strict inventory, atomic simultaneous COD purchases, order lifecycle, and single-time cancel restoration', async () => {
        const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: 'admin', password: 'admin123' })
        });
        const { token } = await loginRes.json();
        
        const customerDetails = {
            fullName: 'Priya Nair',
            mobileNumber: '9845012345',
            email: 'priya@example.com',
            houseNo: '18B',
            streetArea: 'MG Road',
            landmark: 'Opposite Park',
            city: 'Bengaluru',
            state: 'Karnataka',
            pinCode: '560001',
            deliveryInstructions: ''
        };
        
        // 1. Set Amul Taaza Milk stock to 10
        await fetch(`${baseUrl}/api/products/prod-amul-taaza/stock`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ stockQuantity: 10, isAvailable: true })
        });
        
        // 2. Reject order exceeding available stock (12 > 10)
        const overOrderRes = await fetch(`${baseUrl}/api/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customerDetails,
                items: [{ productId: 'prod-amul-taaza', quantity: 12 }],
                paymentMethod: 'COD'
            })
        });
        expect(overOrderRes.status).toBe(409);
        const overOrderData = await overOrderRes.json();
        expect(overOrderData.error).toContain('Only 10');
        
        // 3. Valid multi-item COD order (3 units Amul Taaza + 2 units Amul Butter)
        const validOrderRes = await fetch(`${baseUrl}/api/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customerDetails,
                items: [
                    { productId: 'prod-amul-taaza', quantity: 3 },
                    { productId: 'prod-amul-butter', quantity: 2 }
                ],
                paymentMethod: 'COD'
            })
        });
        expect(validOrderRes.status).toBe(201);
        const { order } = await validOrderRes.json();
        expect(order.orderId).toMatch(/^RM-/);
        expect(order.paymentMethod).toBe('COD');
        expect(order.orderStatus).toBe('Order Placed');
        expect(order.totalQuantity).toBe(5);
        
        // Stock of Amul Taaza must now be 7 (10 - 3) and soldQuantity = 3
        const afterProd = await (await fetch(`${baseUrl}/api/products/prod-amul-taaza`)).json();
        expect(afterProd.product.stockQuantity).toBe(7);
        expect(afterProd.product.soldQuantity).toBe(3);
        
        // 4. Simultaneous purchases test: Set stock = 5, two customers try buying 4 units concurrently
        await fetch(`${baseUrl}/api/products/prod-amul-taaza/stock`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ stockQuantity: 5, isAvailable: true })
        });
        
        const [sim1, sim2] = await Promise.all([
            fetch(`${baseUrl}/api/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerDetails,
                    items: [{ productId: 'prod-amul-taaza', quantity: 4 }],
                    paymentMethod: 'COD'
                })
            }),
            fetch(`${baseUrl}/api/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerDetails,
                    items: [{ productId: 'prod-amul-taaza', quantity: 4 }],
                    paymentMethod: 'COD'
                })
            })
        ]);
        
        const statuses = [sim1.status, sim2.status].sort();
        expect(statuses).toEqual([201, 409]);
        
        const afterConcurrent = await (await fetch(`${baseUrl}/api/products/prod-amul-taaza`)).json();
        expect(afterConcurrent.product.stockQuantity).toBe(1);
        
        // 5. Out of stock rejection (set stock = 0)
        await fetch(`${baseUrl}/api/products/prod-amul-gold/stock`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ stockQuantity: 0 })
        });
        const outOrderRes = await fetch(`${baseUrl}/api/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customerDetails,
                items: [{ productId: 'prod-amul-gold', quantity: 1 }],
                paymentMethod: 'COD'
            })
        });
        expect(outOrderRes.status).toBe(409);
        
        // 6. Admin views orders & cancels first order -> stock restores ONCE (1 + 3 = 4)
        const adminOrders = await (await fetch(`${baseUrl}/api/orders`, { headers: { Authorization: `Bearer ${token}` } })).json();
        expect(adminOrders.orders.length).toBe(2);
        
        const cancel1 = await fetch(`${baseUrl}/api/orders/${order.orderId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ orderStatus: 'Cancelled' })
        });
        expect(cancel1.status).toBe(200);
        const afterCancel1 = await (await fetch(`${baseUrl}/api/products/prod-amul-taaza`)).json();
        expect(afterCancel1.product.stockQuantity).toBe(4);
        
        // Attempt duplicate cancel on same order -> must NOT restore stock a second time
        const cancel2 = await fetch(`${baseUrl}/api/orders/${order.orderId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ orderStatus: 'Cancelled' })
        });
        expect(cancel2.status).toBe(200);
        const afterCancel2 = await (await fetch(`${baseUrl}/api/products/prod-amul-taaza`)).json();
        expect(afterCancel2.product.stockQuantity).toBe(4);
        
        // 7. Admin stats include order & sales metrics
        const statsRes = await (await fetch(`${baseUrl}/api/notifications/admin-stats`, {
            headers: { Authorization: `Bearer ${token}` }
        })).json();
        expect(statsRes.totalOrders).toBe(2);
        expect(statsRes.pendingOrders).toBe(1);
        expect(statsRes.totalSales).toBeGreaterThan(0);
    });
});
