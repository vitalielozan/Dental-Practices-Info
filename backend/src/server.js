import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { sessionConfig } from './config/sessionConfig.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

try {
  sessionConfig();
  await connectDB();
  const port = process.env.PORT || 5000;
  const host = process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1';
  createApp().listen({ port, host }, () => console.log(`Server is listening on port ${port}`));
} catch (error) {
  console.error(`API startup failed (${error.name}). Verify session configuration and MongoDB connectivity.`);
  process.exitCode = 1;
}
