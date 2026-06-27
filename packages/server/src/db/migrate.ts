import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, sqlite } from './client.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_FOLDER = path.resolve(__dirname, '../../drizzle');

const CONFIG_DEFAULTS: Record<string, string> = {
  ntfy_topic: `deardiary-${Math.random().toString(36).slice(2, 8)}`,
  notification_time: '08:00',
  questions_per_day: '5',
  weak_topic_window_days: '14',
  weak_topic_threshold: '0.5',
};

export function runMigrations() {
  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });

  const insertConfig = sqlite.prepare(
    'INSERT OR IGNORE INTO config (key, value) VALUES (?, ?)'
  );
  for (const [key, value] of Object.entries(CONFIG_DEFAULTS)) {
    insertConfig.run(key, value);
  }

  console.log('Database ready');
}

// Allow running directly: tsx src/db/migrate.ts
runMigrations();
