import { Router } from 'express';
import { CustomerPreferencesSchema } from '@supermarket/shared';
import { db } from '../db/store.js';
import { validateBody } from '../middleware/validate.js';
import { socketManager } from '../realtime/socketio.js';

export const preferencesRouter = Router();

// GET /api/preferences/:customerId - Public anonymous customer preferences
preferencesRouter.get('/:customerId', async (req, res) => {
    try {
        const { customerId } = req.params;
        if (!customerId || customerId.length < 6) {
            return res.status(400).json({ error: 'Valid customer identifier is required' });
        }
        const prefs = await db.getCustomerPreferences(customerId);
        return res.json(prefs);
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to fetch preferences', message: err.message });
    }
});

// PUT /api/preferences/:customerId - Validates using identical shared Zod schema
preferencesRouter.put('/:customerId', validateBody(CustomerPreferencesSchema), async (req, res) => {
    try {
        const { customerId } = req.params;
        if (req.body.customerId !== customerId) {
            return res.status(400).json({
                error: 'Validation Error',
                details: { customerId: 'Path customerId does not match body customerId' }
            });
        }
        
        const updated = await db.saveCustomerPreferences(req.body);
        socketManager.emitToCustomer(customerId, 'preferences_updated', updated);
        
        return res.json({
            success: true,
            message: 'Notification preferences saved successfully',
            preferences: updated
        });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to save preferences', message: err.message });
    }
});
