import { describe, it, expect, beforeEach } from 'vitest';
import { FanOutEngine } from '../src/engine/fanout.js';
import { db } from '../src/db/store.js';

describe('FanOutEngine & Honest Channel Delivery Status', () => {
    beforeEach(() => {
        db.resetMemory();
    });
    
    it('delivers In-App notification and honestly marks Email as failed when SMTP is not configured', async () => {
        await db.saveCustomerPreferences({
            customerId: 'cust-email-test',
            inApp: true,
            email: true,
            emailAddress: 'customer@example.com',
            push: false
        });
        
        const notif = await FanOutEngine.dispatch({
            title: 'Fresh Strawberries 40% Off',
            message: 'Limited weekend harvest discount in Produce.',
            type: 'discount',
            targetAudience: 'all_customers',
            priority: 'important',
            channels: { inApp: true, email: true, push: true }
        }, 'admin-1');
        
        expect(notif.deliveryStatus.inApp.status).toBe('delivered');
        expect(notif.deliveryStatus.email.status).toBe('failed');
        expect(notif.deliveryStatus.email.reason).toContain('SMTP server');
        expect(notif.deliveryStatus.push.status).toBe('skipped');
    });
    
    it('skips push gracefully when no granted browser push subscription exists', async () => {
        const notif = await FanOutEngine.dispatch({
            title: 'New Product: Organic Almond Butter',
            message: 'Now stocked in Grocery Aisle 3.',
            type: 'new_product',
            targetAudience: 'all_customers',
            priority: 'normal',
            channels: { inApp: true, email: false, push: true }
        }, 'admin-1');
        
        expect(notif.deliveryStatus.inApp.status).toBe('delivered');
        expect(notif.deliveryStatus.push.status).toBe('skipped');
    });
});
