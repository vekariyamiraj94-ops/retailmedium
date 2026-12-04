import { Router } from 'express';
import { NotificationFilterSchema, CreateNotificationSchema, UpdateNotificationSchema, BulkDeleteNotificationsSchema, MarkReadBatchSchema } from '@supermarket/shared';
import { db } from '../db/store.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAdminAuth } from '../middleware/auth.js';
import { FanOutEngine } from '../engine/fanout.js';
import { socketManager } from '../realtime/socketio.js';

export const notificationsRouter = Router();

// GET /api/notifications - Public customer endpoint (personalized read state by customerId)
notificationsRouter.get('/', validateQuery(NotificationFilterSchema), async (req, res) => {
    try {
        const customerId = req.query.customerId || req.headers['x-customer-id'] || undefined;
        const result = await db.getNotifications({
            ...req.query,
            customerId
        });
        return res.json(result);
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to load notifications', message: err.message });
    }
});

// GET /api/notifications/admin-stats - Protected Admin Overview Metrics
notificationsRouter.get('/admin-stats', requireAdminAuth, async (_req, res) => {
    try {
        const stats = await db.getAdminStats();
        return res.json({
            ...stats,
            connectedCustomers: socketManager.getConnectedCustomerCount(),
            connectedBrowsers: socketManager.getConnectedSocketCount()
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to load admin stats', message: err.message });
    }
});

// POST /api/notifications/send - Protected Admin broadcast to all customers
notificationsRouter.post('/send', requireAdminAuth, validateBody(CreateNotificationSchema), async (req, res) => {
    try {
        const notification = await FanOutEngine.dispatch(req.body, req.admin.id);
        return res.status(201).json({
            success: true,
            message: 'Notification broadcasted to customers',
            notification
        });
    }
    catch (err) {
        console.error('Notification dispatch error:', err);
        return res.status(500).json({ error: 'Failed to send notification', message: err.message });
    }
});

// PUT /api/notifications/:id - Protected Admin edit notification
notificationsRouter.put('/:id', requireAdminAuth, validateBody(UpdateNotificationSchema), async (req, res) => {
    try {
        const updated = await db.updateNotification(req.params.id, req.body);
        if (!updated) {
            return res.status(404).json({ error: 'Notification not found' });
        }
        socketManager.broadcastToAllCustomers('notification_updated', updated);
        return res.json({
            success: true,
            message: 'Notification updated',
            notification: updated
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to update notification', message: err.message });
    }
});

// POST /api/notifications/bulk-delete - Protected Admin bulk delete
notificationsRouter.post('/bulk-delete', requireAdminAuth, validateBody(BulkDeleteNotificationsSchema), async (req, res) => {
    try {
        const deletedIds = await db.bulkDeleteNotifications(req.body.ids);
        if (deletedIds.length > 0) {
            socketManager.broadcastToAllCustomers('notifications_deleted', { deletedIds });
        }
        return res.json({
            success: true,
            deletedCount: deletedIds.length,
            deletedIds
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to delete notifications', message: err.message });
    }
});

// DELETE /api/notifications/:id - Protected Admin single delete
notificationsRouter.delete('/:id', requireAdminAuth, async (req, res) => {
    try {
        const deleted = await db.deleteNotification(req.params.id);
        if (!deleted) {
            return res.status(404).json({ error: 'Notification not found' });
        }
        socketManager.broadcastToAllCustomers('notifications_deleted', {
            deletedIds: [req.params.id]
        });
        return res.json({
            success: true,
            deletedId: req.params.id
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to delete notification', message: err.message });
    }
});

// POST /api/notifications/mark-read - Public customer mark read (fenced & idempotent)
notificationsRouter.post('/mark-read', validateBody(MarkReadBatchSchema), async (req, res) => {
    try {
        const { customerId, notificationIds, markAll, readBeforeTimestamp, idempotencyKey } = req.body;
        const { markedIds, unreadCount } = await db.markNotificationsRead(customerId, {
            notificationIds,
            markAll,
            readBeforeTimestamp,
            idempotencyKey
        });
        
        // Multi-tab sync across open tabs of this customer browser
        socketManager.emitToCustomer(customerId, 'notifications_read', {
            markedIds,
            unreadCount,
            readBeforeTimestamp
        });
        
        return res.json({
            success: true,
            markedCount: markedIds.length,
            markedIds,
            unreadCount,
            readBeforeTimestamp
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to mark notifications read', message: err.message });
    }
});
