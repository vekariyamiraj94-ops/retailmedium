import { Router, Request, Response } from 'express';
import { HomepageSettingsSchema, CompanyInfoSettingsSchema } from '@supermarket/shared';
import { db } from '../db/store';
import { validateBody } from '../middleware/validate';
import { requireAdminAuth } from '../middleware/auth';

export const settingsRouter = Router();

// GET /api/settings/homepage - Public homepage CMS content
settingsRouter.get('/homepage', async (_req: Request, res: Response) => {
  try {
    const settings = await db.getHomepageSettings();
    return res.json({ settings });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to load homepage settings', message: err.message });
  }
});

// PUT /api/settings/homepage - Admin update homepage CMS content
settingsRouter.put(
  '/homepage',
  requireAdminAuth,
  validateBody(HomepageSettingsSchema),
  async (req: Request, res: Response) => {
    try {
      const settings = await db.updateHomepageSettings(req.body);
      return res.json({ settings });
    } catch (err: any) {
      return res.status(500).json({ error: 'Failed to update homepage settings', message: err.message });
    }
  }
);

// GET /api/settings/company - Public About Us & Contact Info CMS
settingsRouter.get('/company', async (_req: Request, res: Response) => {
  try {
    const info = await db.getCompanyInfo();
    return res.json({ info });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to load company info', message: err.message });
  }
});

// PUT /api/settings/company - Admin update About Us & Contact Info CMS
settingsRouter.put(
  '/company',
  requireAdminAuth,
  validateBody(CompanyInfoSettingsSchema),
  async (req: Request, res: Response) => {
    try {
      const info = await db.updateCompanyInfo(req.body);
      return res.json({ info });
    } catch (err: any) {
      return res.status(500).json({ error: 'Failed to update company info', message: err.message });
    }
  }
);
