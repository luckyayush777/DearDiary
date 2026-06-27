import { Hono } from 'hono';
import { sqlite } from '../db/client.js';
import { rearmScheduler } from '../services/scheduler.js';

const router = new Hono();

// GET /config
router.get('/', (c) => {
  const rows = sqlite.prepare('SELECT key, value FROM config').all() as Array<{ key: string; value: string }>;
  return c.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});

// PATCH /config
router.patch('/', async (c) => {
  const body = await c.req.json<Record<string, string>>();
  const update = sqlite.prepare('INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)');

  for (const [key, value] of Object.entries(body)) {
    update.run(key, String(value));
  }

  if ('notification_time' in body) {
    rearmScheduler();
  }

  const rows = sqlite.prepare('SELECT key, value FROM config').all() as Array<{ key: string; value: string }>;
  return c.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});

export default router;
