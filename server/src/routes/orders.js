import { Router } from 'express';
import { PlaceOrderSchema, ValidateCartSchema, UpdateOrderStatusSchema } from '@supermarket/shared';
import { db } from '../db/store.js';
import { validateBody } from '../middleware/validate.js';
import { requireAdminAuth } from '../middleware/auth.js';
import { socketManager } from '../realtime/socketio.js';

export const ordersRouter = Router();

// POST /api/orders/validate-cart - Public server-side stock & price verification
ordersRouter.post('/validate-cart', validateBody(ValidateCartSchema), async (req, res) => {
    try {
        const result = await db.validateCartItems(req.body.items);
        return res.json(result);
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to validate cart', message: err.message });
    }
});

// POST /api/orders - Public COD order placement with atomic stock reservation
ordersRouter.post('/', validateBody(PlaceOrderSchema), async (req, res) => {
    try {
        const result = await db.placeOrder(req.body);
        if (!result.order) {
            return res.status(result.status || 409).json({
                error: result.error || 'Insufficient stock',
                stockErrors: result.stockErrors || []
            });
        }
        
        socketManager.broadcastToAllCustomers('catalog_updated', {
            type: 'order_placed',
            orderId: result.order.orderId
        });
        
        return res.status(201).json({
            success: true,
            message: 'Your order has been placed successfully!',
            order: result.order
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to place order', message: err.message });
    }
});

// GET /api/orders - Protected Admin list of all customer orders
ordersRouter.get('/', requireAdminAuth, async (req, res) => {
    try {
        const status = typeof req.query.status === 'string' ? req.query.status : undefined;
        const search = typeof req.query.search === 'string' ? req.query.search : undefined;
        const orders = await db.getOrders({ status, search });
        return res.json({ orders, total: orders.length });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to load orders', message: err.message });
    }
});

// GET /api/orders/:orderId - Public order lookup by unique orderId for confirmation page
ordersRouter.get('/:orderId', async (req, res) => {
    try {
        const order = await db.getOrderById(req.params.orderId);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        return res.json({ order });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to load order', message: err.message });
    }
});

// PATCH /api/orders/:orderId/status - Protected Admin order status management & cancel stock restoration
ordersRouter.patch('/:orderId/status', requireAdminAuth, validateBody(UpdateOrderStatusSchema), async (req, res) => {
    try {
        const updated = await db.updateOrderStatus(req.params.orderId, req.body.orderStatus);
        if (!updated) {
            return res.status(404).json({ error: 'Order not found' });
        }
        
        if (req.body.orderStatus === 'Cancelled') {
            socketManager.broadcastToAllCustomers('catalog_updated', {
                type: 'order_cancelled',
                orderId: updated.orderId
            });
        }
        
        return res.json({
            success: true,
            order: updated
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to update order status', message: err.message });
    }
});
