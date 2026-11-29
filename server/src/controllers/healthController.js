import { getDatabase } from '../database/db.js';

export function getHealth(req, res) {
  const db = getDatabase();
  db.prepare('SELECT 1 AS ok').get();
  res.json({
    status: 'ok',
    service: 'ArivuKadai AI API',
    database: 'connected',
    aiMode: process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '' ? 'gemini' : 'local-fallback',
    timestamp: new Date().toISOString(),
  });
}
