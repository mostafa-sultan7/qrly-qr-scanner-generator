import type { SQLiteDatabase } from 'expo-sqlite';

import { runMigrations } from './migrate';

const migrations = [
  async (db: SQLiteDatabase) => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS qr_codes (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        type TEXT NOT NULL,
        content TEXT NOT NULL,
        fields TEXT NOT NULL DEFAULT '{}',
        style TEXT NOT NULL,
        created_at TEXT NOT NULL,
        local_image_uri TEXT
      );
      CREATE TABLE IF NOT EXISTS scan_history (
        id TEXT PRIMARY KEY NOT NULL,
        content TEXT NOT NULL,
        detected_type TEXT NOT NULL,
        scanned_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_scan_time ON scan_history(scanned_at);
    `);
  },
];

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await runMigrations(db, migrations);
}
