import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../src/db/store.js';

describe('Concurrency Fencing, Idempotency & Category Safety', () => {
    beforeEach(() => {
        db.resetMemory();
    });
    
    it('prevents newly arrived notifications from being marked read during in-flight mark-all-read', async () => {
        const customerId = 'cust-browser-a';
        const beforeMark = await db.getNotifications({ customerId });
        expect(beforeMark.unreadCount).toBeGreaterThan(0);
        
        const markBoundary = new Date().toISOString();
        
        // Inject a notification created AFTER markBoundary
        const futureCreatedAt = new Date(Date.now() + 100).toISOString();
        await db.addNotification({
            id: 'notif-inflight-1',
            title: 'Urgent Flash Offer: Sourdough 50% Off',
            message: 'Arrived during mark-all-read transit.',
            type: 'special_offer',
            targetAudience: 'all_customers',
            priority: 'urgent',
            createdAt: futureCreatedAt,
            createdBy: 'admin-1',
            isRead: false,
            readAt: null,
            channels: { inApp: true, email: false, push: false },
            deliveryStatus: {
                inApp: { status: 'delivered', deliveredCount: 1, reason: 'Live' },
                email: { status: 'skipped', sentCount: 0, failedCount: 0, reason: 'Off' },
                push: { status: 'skipped', sentCount: 0, failedCount: 0, reason: 'Off' }
            }
        });
        
        const result = await db.markNotificationsRead(customerId, {
            markAll: true,
            readBeforeTimestamp: markBoundary,
            idempotencyKey: 'idemp-test-1'
        });
        
        expect(result.markedIds).not.toContain('notif-inflight-1');
        expect(result.unreadCount).toBe(1);
        
        // Repeating with the same idempotencyKey returns the exact same result safely
        const replay = await db.markNotificationsRead(customerId, {
            markAll: true,
            readBeforeTimestamp: markBoundary,
            idempotencyKey: 'idemp-test-1'
        });
        expect(replay).toEqual(result);
    });
    
    it('isolates read state across two separate customer browsers', async () => {
        const markBoundary = new Date().toISOString();
        await db.markNotificationsRead('cust-browser-1', {
            markAll: true,
            readBeforeTimestamp: markBoundary,
            idempotencyKey: 'idemp-b1'
        });
        
        const feed1 = await db.getNotifications({ customerId: 'cust-browser-1' });
        const feed2 = await db.getNotifications({ customerId: 'cust-browser-2' });
        
        expect(feed1.unreadCount).toBe(0);
        expect(feed2.unreadCount).toBeGreaterThan(0);
    });
    
    it('prevents deleting a category that still contains products', async () => {
        const deleteAttempt = await db.deleteCategory('cat-atta-rice-dal');
        expect(deleteAttempt.deleted).toBe(false);
        expect(deleteAttempt.error).toContain('Cannot delete');
        
        const emptyCat = await db.createCategory({
            name: 'Seasonal Test',
            description: 'Temporary empty category',
            icon: '🎃',
            imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500'
        });
        
        const deleteEmpty = await db.deleteCategory(emptyCat.id);
        expect(deleteEmpty.deleted).toBe(true);
    });
});
