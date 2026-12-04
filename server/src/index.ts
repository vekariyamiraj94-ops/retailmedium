import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectMongoDB } from './db/connect';
import { socketManager } from './realtime/socketio';
import { authRouter } from './routes/auth';
import { categoriesRouter } from './routes/categories';
import { productsRouter } from './routes/products';
import { notificationsRouter } from './routes/notifications';
import { preferencesRouter } from './routes/preferences';
import { pushRouter } from './routes/push';
import { uploadRouter } from './routes/upload';
import { offersRouter } from './routes/offers';
import { settingsRouter } from './routes/settings';
import { ordersRouter } from './routes/orders';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Ensure uploads directory exists
const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(uploadsDir));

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

// Initialize Socket.IO real-time hub
socketManager.initialize(server);

// Production SPA fallback so direct route access and page refreshes work
const clientDistDir = path.resolve(process.cwd(), '../client/dist');
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/uploads') ||
      req.path.startsWith('/socket.io')
    ) {
      return next();
    }
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;

// Connect to MongoDB and start listening (skip auto-listen during Vitest imports if NODE_ENV=test)
if (process.env.NODE_ENV !== 'test') {
  connectMongoDB().then(() => {
    server.listen(PORT, () => {
      console.log(`🛒 [Retailmedium Server] Running on http://localhost:${PORT}`);
      console.log(`🔌 [Socket.IO Hub] Ready on http://localhost:${PORT}/socket.io/`);
    });
  });
}

export { app, server };
