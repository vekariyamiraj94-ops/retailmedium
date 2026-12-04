import { Router } from 'express';
import { HomepageSettingsSchema, CompanyInfoSettingsSchema } from '@supermarket/shared';
import { db } from '../db/store.js';
import { validateBody } from '../middleware/validate.js';
import { requireAdminAuth } from '../middleware/auth.js';

export const settingsRouter = Router();

// GET /api/settings/homepage - Public homepage CMS content
settingsRouter.get('/homepage', async (_req, res) => {
    try {
        const settings = await db.getHomepageSettings();
        return res.json({ settings });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to load homepage settings', message: err.message });
    }
});

// PUT /api/settings/homepage - Admin update homepage CMS content
settingsRouter.put('/homepage', requireAdminAuth, validateBody(HomepageSettingsSchema), async (req, res) => {
    try {
        const settings = await db.updateHomepageSettings(req.body);
        return res.json({ settings });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to update homepage settings', message: err.message });
    }
});

// GET /api/settings/company - Public About Us & Contact Info CMS
settingsRouter.get('/company', async (_req, res) => {
    try {
        const info = await db.getCompanyInfo();
        return res.json({ info });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to load company info', message: err.message });
    }
});

// PUT /api/settings/company - Admin update About Us & Contact Info CMS
settingsRouter.put('/company', requireAdminAuth, validateBody(CompanyInfoSettingsSchema), async (req, res) => {
    try {
        const info = await db.updateCompanyInfo(req.body);
        return res.json({ info });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to update company info', message: err.message });
    }
});
