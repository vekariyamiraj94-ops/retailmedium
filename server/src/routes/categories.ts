import { Router, Request, Response } from 'express';
import { CategoryInputSchema } from '@supermarket/shared';
import { db } from '../db/store';
import { validateBody } from '../middleware/validate';
import { requireAdminAuth } from '../middleware/auth';
import { socketManager } from '../realtime/socketio';

export const categoriesRouter = Router();

// GET /api/categories - Public endpoint for customers and admin
categoriesRouter.get('/', async (req: Request, res: Response) => {
  try {
    const includeDisabled = req.query.includeDisabled === 'true';
    const categories = await db.getCategories({ includeDisabled });
    return res.json({ categories });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to load categories', message: err.message });
  }
});

// PATCH /api/categories/:id/status - Admin enable/disable category
categoriesRouter.patch('/:id/status', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const updated = await db.toggleCategoryStatus(req.params.id);
    if (!updated) {
      return res.status(404).json({ error: 'Category not found' });
    }
    socketManager.broadcastToAllCustomers('catalog_updated', { type: 'category_status', id: updated.id });
    return res.json({ category: updated });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update category status', message: err.message });
  }
});

// POST /api/categories - Admin create category
categoriesRouter.post(
  '/',
  requireAdminAuth,
  validateBody(CategoryInputSchema),
  async (req: Request, res: Response) => {
    try {
      const category = await db.createCategory(req.body);
      socketManager.broadcastToAllCustomers('catalog_updated', { type: 'category_created', id: category.id });
      return res.status(201).json({ category });
    } catch (err: any) {
      return res.status(500).json({ error: 'Failed to create category', message: err.message });
    }
  }
);

// PUT /api/categories/:id - Admin update category
categoriesRouter.put(
  '/:id',
  requireAdminAuth,
  validateBody(CategoryInputSchema),
  async (req: Request, res: Response) => {
    try {
      const updated = await db.updateCategory(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: 'Category not found' });
      }
      socketManager.broadcastToAllCustomers('catalog_updated', { type: 'category_updated', id: updated.id });
      return res.json({ category: updated });
    } catch (err: any) {
      return res.status(500).json({ error: 'Failed to update category', message: err.message });
    }
  }
);

// DELETE /api/categories/:id - Admin delete category (prevents deletion if products exist)
categoriesRouter.delete('/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const result = await db.deleteCategory(req.params.id);
    if (!result.deleted) {
      const status = result.error === 'Category not found' ? 404 : 400;
      return res.status(status).json({ error: result.error });
    }
    socketManager.broadcastToAllCustomers('catalog_updated', { type: 'category_deleted', id: req.params.id });
    return res.json({ success: true, message: 'Category deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete category', message: err.message });
  }
});
