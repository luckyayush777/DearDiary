import { Hono } from 'hono';
import { sqlite } from '../db/client.js';
import { getNotificationPayload } from '../services/weakTopicEngine.js';
import { sendNotification } from '../services/notifier.js';

const router = new Hono();

// GET /notifications/preview
router.get('/preview', (c) => {
  const payload = getNotificationPayload();
  return c.json(payload);
});

// POST /notifications/send-now
router.post('/send-now', async (c) => {
  const payload = getNotificationPayload();
  if (payload.questions.length === 0) {
    return c.json({ ok: false, error: 'No questions to send — add some questions first.' });
  }
  const result = await sendNotification(payload);
  return c.json(result, result.ok ? 200 : 500);
});

// GET /notifications/history
router.get('/history', (c) => {
  const rows = sqlite.prepare(`
    SELECT * FROM notification_log ORDER BY sent_at DESC LIMIT 50
  `).all() as Array<{
    id: number; sent_at: number; topics_sent: string;
    question_ids: string; status: string; error_msg: string | null;
  }>;

  return c.json(rows.map((r) => ({
    ...r,
    topics_sent: JSON.parse(r.topics_sent) as string[],
    question_ids: JSON.parse(r.question_ids) as number[],
  })));
});

export default router;
