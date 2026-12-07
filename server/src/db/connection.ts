import Database from 'better-sqlite3';
import { env } from '../config/env.js';
import { initSchema } from './schema.js';

export function createDatabase(dbPath: string = env.DB_PATH): Database.Database {
  const db = new Database(dbPath);
  initSchema(db);
  return db;
}
