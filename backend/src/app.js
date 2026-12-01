import express from 'express';
import cors from 'cors';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import praxisRoutes from './routes/praxisRoutes.js';
import authRouter from './routes/authRouter.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import favoriteRoutes from './routes/favoriteRoutes.js';
import commentRoutes from './routes/commentRoutes.js';

const distPath = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));

export function createApp({ auth = authRouter } = {}) {
  const app = express();

  if (process.env.NODE_ENV !== 'production') {
    app.use(cors({
      origin: process.env.CLIENT_URL,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-Request'],
    }));
  }

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use('/api/auth', auth);
  app.use('/api/praxen', praxisRoutes);
  app.use('/api/appointments', appointmentRoutes);
  app.use('/api/favorites', favoriteRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/uploads', (_req, res) => res.status(404).set('Cache-Control', 'no-store').end());

  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
    return res.status(status).set('Cache-Control', 'no-store').json({ message: 'Request could not be processed' });
  });

  if (process.env.NODE_ENV === 'production' && existsSync(path.join(distPath, 'index.html'))) {
    app.get('/reset-password', (_req, res, next) => {
      res.set({ 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' });
      next();
    });
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  return app;
}
