import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB } from './config/db.js';
import praxisRoutes from './routes/praxisRoutes.js';
import authRouter from './routes/authRouter.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import favoriteRoutes from './routes/favoriteRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import { sessionConfig } from './config/sessionConfig.js';

dotenv.config({ path: './.env' });
sessionConfig();

const app = express();
const PORT = process.env.PORT || 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (process.env.NODE_ENV !== 'production') {
  app.use(
    cors({
      origin: process.env.CLIENT_URL,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRouter);
app.use('/api/praxen', praxisRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/comments', commentRoutes);

app.use('/uploads', (_req, res) => res.status(404).set('Cache-Control', 'no-store').end());

// Frontend serving

if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../../frontend/dist');
  const indexFile = path.join(
    __dirname,
    '../../frontend',
    'dist',
    'index.html',
  );

  if (fs.existsSync(indexFile)) {
    app.use(express.static(distPath));
    app.get('/{*splat}', (req, res) => {
      res.sendFile(indexFile);
    });
  } else {
    console.error('index.html not exist in frontend/dist');
  }
}

connectDB()
  .then(async () => {
    app.listen(PORT, () => {
      console.log(`Server is started at http://localhost:${PORT}`);
    });
  })
  .catch((error) => console.log(`${error} did not connected`));
