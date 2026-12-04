import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectMongoDB } from './db/connect.js';
import { socketManager } from './realtime/socketio.js';
import { authRouter } from './routes/auth.js';
import { categoriesRouter } from './routes/categories.js';
import { productsRouter } from './routes/products.js';
import { notificationsRouter } from './routes/notifications.js';
import { preferencesRouter } from './routes/preferences.js';
import { pushRouter } from './routes/push.js';
import { uploadRouter } from './routes/upload.js';
import { offersRouter } from './routes/offers.js';
import { settingsRouter } from './routes/settings.js';
import { ordersRouter } from './routes/orders.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRootDir = path.resolve(__dirname, '..');

const app = express();
const server = http.createServer(app);

// Ensure uploads directory exists locally regardless of working directory
const uploadsDir = path.resolve(serverRootDir, 'uploads');
if (!process.env.VERCEL) {
    try {
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }
    }
    catch {
        // Ignore mkdir errors in read-only environments
    }
}

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
if (fs.existsSync(uploadsDir)) {
    app.use('/uploads', express.static(uploadsDir));
}

// Ensure DB connection / fallback initialization runs once before API requests (essential for Vercel serverless)
let initPromise = null;
export function ensureInitialized() {
    if (!initPromise) {
        initPromise = connectMongoDB();
    }
    return initPromise;
}

app.use('/api', async (_req, _res, next) => {
    try {
        await ensureInitialized();
        next();
    }
    catch (err) {
        next(err);
    }
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/products', productsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/preferences', preferencesRouter);
app.use('/api/push', pushRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/offers', offersRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/orders', ordersRouter);

app.get('/api/health', (_req, res) => {
    res.json({
        status: 'healthy',
        service: 'Retailmedium Supermarket & Smart Notifications Centre',
        timestamp: new Date().toISOString()
    });
});

// Initialize Socket.IO real-time hub (skip in Vercel stateless serverless runtime)
if (!process.env.VERCEL) {
    socketManager.initialize(server);
}

// Production SPA fallback so direct route access and page refreshes work
const clientDistDir = path.resolve(serverRootDir, '../client/dist');
if (!process.env.VERCEL && fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api') ||
            req.path.startsWith('/uploads') ||
            req.path.startsWith('/socket.io')) {
            return next();
        }
        res.sendFile(path.join(clientDistDir, 'index.html'));
    });
}

const PORT = process.env.PORT || 3001;

// Connect to MongoDB and start listening (skip auto-listen during Vitest imports or Vercel serverless)
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
    ensureInitialized().then(() => {
        server.listen(PORT, () => {
            console.log(`🛒 [Retailmedium Server] Running on http://localhost:${PORT}`);
            console.log(`🔌 [Socket.IO Hub] Ready on http://localhost:${PORT}/socket.io/`);
        });
    });
}

export default app;
export { app, server };
