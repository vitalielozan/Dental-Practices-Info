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
import { createPublicSite, publicOrigin } from './services/publicSite.js';

const distPath = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));

export function createApp({
  auth = authRouter,
  serveFrontend = process.env.NODE_ENV === 'production' && existsSync(path.join(distPath, 'index.html')),
  publicDemo = process.env.NODE_ENV === 'production',
} = {}) {
  const app = express();
  app.disable('x-powered-by');
  const httpsProduction = process.env.NODE_ENV === 'production' && publicOrigin(process.env)?.startsWith('https://');
  app.use((_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
    });
    if (httpsProduction) res.set('Strict-Transport-Security', 'max-age=31536000');
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    app.use(cors({
      origin: process.env.CLIENT_URL,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-Request'],
    }));
  }

  app.use(['/api', '/uploads'], (_req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
    next();
  });
  if (publicDemo) {
    app.use('/api', (req, res, next) => {
      if (['GET', 'HEAD'].includes(req.method) &&
          /^\/(?:praxen(?:\/(?:search|[a-f0-9]{24}))?|comments\/[a-f0-9]{24})\/?$/i.test(req.path)) return next();
      return res.status(403).json({ code: 'DEMO_READ_ONLY', message: 'Public demonstration is read-only' });
    });
  }
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use('/api/auth', auth);
  app.use('/api/praxen', praxisRoutes);
  app.use('/api/appointments', appointmentRoutes);
  app.use('/api/favorites', favoriteRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api', (_req, res) => res.status(404).json({ message: 'Not found' }));
  app.use('/uploads', (_req, res) => res.status(404).end());

  if (serveFrontend) app.use(createPublicSite(distPath, publicDemo));

  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
    return res.status(status).set('Cache-Control', 'no-store').json({ message: 'Request could not be processed' });
  });

  return app;
}
