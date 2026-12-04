import { Router } from 'express';
import { ProductInputSchema, ProductFilterSchema, StockUpdateSchema } from '@supermarket/shared';
import { db } from '../db/store.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAdminAuth } from '../middleware/auth.js';
import { socketManager } from '../realtime/socketio.js';

export const productsRouter = Router();

// GET /api/products - Public endpoint with search, category, price, and sorting
productsRouter.get('/', validateQuery(ProductFilterSchema), async (req, res) => {
    try {
        const products = await db.getProducts(req.query);
        return res.json({ products, total: products.length });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to load products', message: err.message });
    }
});

// GET /api/products/:id - Public product details
productsRouter.get('/:id', async (req, res) => {
    try {
        const product = await db.getProductById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        return res.json({ product });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to load product', message: err.message });
    }
});

// POST /api/products - Admin create product
productsRouter.post('/', requireAdminAuth, validateBody(ProductInputSchema), async (req, res) => {
    try {
        const category = await db.getCategoryById(req.body.categoryId);
        if (!category) {
            return res.status(400).json({
                error: 'Validation Failed',
                details: { categoryId: 'Selected category does not exist' }
            });
        }
        const product = await db.createProduct(req.body);
        socketManager.broadcastToAllCustomers('catalog_updated', { type: 'product_created', id: product.id });
        return res.status(201).json({ product });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to create product', message: err.message });
    }
});

// PUT /api/products/:id - Admin update product
productsRouter.put('/:id', requireAdminAuth, validateBody(ProductInputSchema), async (req, res) => {
    try {
        const category = await db.getCategoryById(req.body.categoryId);
        if (!category) {
            return res.status(400).json({
                error: 'Validation Failed',
                details: { categoryId: 'Selected category does not exist' }
            });
        }
        const updated = await db.updateProduct(req.params.id, req.body);
        if (!updated) {
            return res.status(404).json({ error: 'Product not found' });
        }
        socketManager.broadcastToAllCustomers('catalog_updated', { type: 'product_updated', id: updated.id });
        return res.json({ product: updated });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to update product', message: err.message });
    }
});

// PATCH /api/products/:id/availability - Admin toggle availability
productsRouter.patch('/:id/availability', requireAdminAuth, async (req, res) => {
    try {
        const updated = await db.toggleProductAvailability(req.params.id);
        if (!updated) {
            return res.status(404).json({ error: 'Product not found' });
        }
        socketManager.broadcastToAllCustomers('catalog_updated', { type: 'product_availability', id: updated.id });
        return res.json({ product: updated });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to update availability', message: err.message });
    }
});

// PATCH /api/products/:id/stock - Admin inventory stock adjustment
productsRouter.patch('/:id/stock', requireAdminAuth, validateBody(StockUpdateSchema), async (req, res) => {
    try {
        const updated = await db.updateProductStock(req.params.id, req.body);
        if (!updated) {
            return res.status(404).json({ error: 'Product not found' });
        }
        socketManager.broadcastToAllCustomers('catalog_updated', { type: 'product_updated', id: updated.id });
        return res.json({ product: updated });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to update product stock', message: err.message });
    }
});

// DELETE /api/products/:id - Admin delete product
productsRouter.delete('/:id', requireAdminAuth, async (req, res) => {
    try {
        const deleted = await db.deleteProduct(req.params.id);
        if (!deleted) {
            return res.status(404).json({ error: 'Product not found' });
        }
        socketManager.broadcastToAllCustomers('catalog_updated', { type: 'product_deleted', id: req.params.id });
        return res.json({ success: true, message: 'Product deleted successfully' });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to delete product', message: err.message });
    }
});
