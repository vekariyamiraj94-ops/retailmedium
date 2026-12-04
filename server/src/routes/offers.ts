import { Router, Request, Response } from 'express';
import { OfferInputSchema } from '@supermarket/shared';
import { db } from '../db/store';
import { validateBody } from '../middleware/validate';
import { requireAdminAuth } from '../middleware/auth';

export const offersRouter = Router();

// GET /api/offers - Public active offers (admin can pass ?includeDisabled=true)
offersRouter.get('/', async (req: Request, res: Response) => {
  try {
    const includeDisabled = req.query.includeDisabled === 'true';
    const offers = await db.getOffers({ includeDisabled });
    return res.json({ offers });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to load offers', message: err.message });
  }
});

// POST /api/offers - Admin create offer
offersRouter.post(
  '/',
  requireAdminAuth,
  validateBody(OfferInputSchema),
  async (req: Request, res: Response) => {
    try {
      const offer = await db.createOffer(req.body);
      return res.status(201).json({ offer });
    } catch (err: any) {
      return res.status(500).json({ error: 'Failed to create offer', message: err.message });
    }
  }
);

// PUT /api/offers/:id - Admin update offer
offersRouter.put(
  '/:id',
  requireAdminAuth,
  validateBody(OfferInputSchema),
  async (req: Request, res: Response) => {
    try {
      const updated = await db.updateOffer(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Offer not found' });
      return res.json({ offer: updated });
    } catch (err: any) {
      return res.status(500).json({ error: 'Failed to update offer', message: err.message });
    }
  }
);

// PATCH /api/offers/:id/status - Admin toggle enable/disable offer
offersRouter.patch('/:id/status', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const updated = await db.toggleOfferStatus(req.params.id);
    if (!updated) return res.status(404).json({ error: 'Offer not found' });
    return res.json({ offer: updated });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to toggle offer status', message: err.message });
  }
});

// DELETE /api/offers/:id - Admin delete offer
offersRouter.delete('/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const deleted = await db.deleteOffer(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Offer not found' });
    return res.json({ success: true, message: 'Offer deleted' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete offer', message: err.message });
  }
});
