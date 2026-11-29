import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import healthRoutes from './routes/healthRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import summaryRoutes from './routes/summaryRoutes.js';
import voiceRoutes from './routes/voiceRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  const clientOrigin = process.env.CLIENT_ORIGIN || '*';
  app.use(
    cors({
      origin: clientOrigin === '*' ? true : clientOrigin.split(',').map((s) => s.trim()),
    })
  );
  app.use(express.json({ limit: '1mb' }));

  // REST API routes
  app.use('/api/health', healthRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/summary', summaryRoutes);
  app.use('/api/voice', voiceRoutes);

  // Unknown API routes return JSON 404
  app.use('/api', notFoundHandler);

  // Serve built React client when present (Docker / production build)
  const clientDistDir = path.resolve(__dirname, '../../client/dist');
  const indexHtmlPath = path.join(clientDistDir, 'index.html');

  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res) => {
      res.sendFile(indexHtmlPath);
    });
  } else {
    app.get('/', (req, res) => {
      res.status(200).json({
        name: 'ArivuKadai AI API',
        message: 'API is running. Build the client (`npm run build`) to serve the UI from port 3000, or run Vite dev server on port 5173.',
      });
    });
    app.use(notFoundHandler);
  }

  app.use(errorHandler);
  return app;
}
