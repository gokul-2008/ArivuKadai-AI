import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const DEFAULT_DB_PATH = path.resolve(__dirname, '../../data/arivukadai.sqlite');

let dbInstance = null;

/**
 * Resolve the SQLite database file path from env or default location.
 */
export function resolveDbPath(customPath) {
  if (customPath) return customPath;
  if (process.env.DB_PATH && process.env.DB_PATH.trim() !== '') {
    return path.resolve(process.env.DB_PATH.trim());
  }
  return DEFAULT_DB_PATH;
}

/**
 * Initialize SQLite database, run schema migrations, and return the active handle.
 */
export function initDatabase(customPath) {
  const targetPath = resolveDbPath(customPath);
  const isMemory = targetPath === ':memory:';

  if (!isMemory) {
    const dir = path.dirname(targetPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (!isMemory) {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  dbInstance = db;
  return dbInstance;
}

/**
 * Get the initialized database instance, initializing automatically if needed.
 */
export function getDatabase() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

/**
 * Close the active database connection (useful for tests and graceful shutdown).
 */
export function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
