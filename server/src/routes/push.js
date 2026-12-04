import { Router } from 'express';
import { PushSubscriptionSchema } from '@supermarket/shared';
import { db } from '../db/store.js';
import { validateBody } from '../middleware/validate.js';
import { VAPID_PUBLIC_KEY } from '../engine/fanout.js';

export const pushRouter = Router();

// GET /api/push/vapid-public-key
pushRouter.get('/vapid-public-key', (_req, res) => {
    return res.json({ publicKey: VAPID_PUBLIC_KEY });
});

// POST /api/push/subscribe - Register anonymous customer push subscription
pushRouter.post('/subscribe', validateBody(PushSubscriptionSchema), async (req, res) => {
    try {
        await db.savePushSub(req.body);
        return res.status(201).json({
            success: true,
            message: 'Browser push subscription saved',
            subscription: req.body
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to register push subscription', message: err.message });
    }
});

// GET /api/push/status/:customerId
pushRouter.get('/status/:customerId', async (req, res) => {
    try {
        const sub = await db.getPushSub(req.params.customerId);
        return res.json({
            registered: !!sub,
            permission: sub?.permission || 'default'
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to load push status', message: err.message });
    }
});
