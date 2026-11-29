import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDatabase, initDatabase } from './database/db.js';
import { seedDemoData } from './database/seed.js';
import { createApp } from './app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env if present; app must still start cleanly without it
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = Number(process.env.PORT) || 3000;

initDatabase();

// Optional opt-in auto-seed on empty DB (disabled by default unless SEED_ON_EMPTY=true)
if (process.env.SEED_ON_EMPTY === 'true') {
  const seedResult = seedDemoData({ force: false });
  if (seedResult.seeded) {
    console.log(`[Seed] ${seedResult.message}`);
  }
}

const app = createApp();

const server = app.listen(PORT, '0.0.0.0', () => {
  const aiMode = process.env.GEMINI_API_KEY?.trim() ? 'Gemini API + Local Fallback' : 'Local Deterministic Parser';
  console.log(`ArivuKadai AI running on http://localhost:${PORT} (AI: ${aiMode})`);
});

function handleShutdown(signal) {
  console.log(`[Server] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    closeDatabase();
    console.log('[Server] Closed database connection and HTTP server.');
    process.exit(0);
  });
  setTimeout(() => {
    console.error('[Server] Shutdown timed out, forcing exit.');
    process.exit(1);
  }, 5000).unref();
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
