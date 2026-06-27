import { sqlite } from '../db/client.js';
import type { NotificationPayload } from './weakTopicEngine.js';

function getConfig(key: string): string {
  const row = sqlite.prepare('SELECT value FROM config WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value ?? '';
}

function formatRate(rate: number | null): string {
  if (rate === null) return 'unreviewed';
  return `${Math.round(rate * 100)}%`;
}

export async function sendNotification(payload: NotificationPayload): Promise<{ ok: boolean; error?: string }> {
  const ntfyTopic = getConfig('ntfy_topic');
  if (!ntfyTopic) return { ok: false, error: 'ntfy_topic not configured' };

  const weakStr = payload.weak_topics
    .slice(0, 3)
    .map((t) => `${t.topic} (${formatRate(t.solve_rate)})`)
    .join(', ');

  const questionList = payload.questions
    .map((q, i) => `${i + 1}. [${q.difficulty}] ${q.title} — ${q.topic}`)
    .join('\n');

  const body = [
    weakStr ? `Weak topics: ${weakStr}` : 'Time for some review!',
    '',
    questionList,
    '',
    'Open: http://localhost:5173',
  ].join('\n');

  const titleRaw = `DearDiary - ${payload.questions.length} question${payload.questions.length !== 1 ? 's' : ''} to review`;
  // HTTP headers must be Latin-1; replace any char above U+00FF
  const title = titleRaw.replace(/[^\x00-\xFF]/g, '?');

  let status: 'success' | 'failed' = 'success';
  let errorMsg: string | null = null;

  try {
    const res = await fetch(`https://ntfy.sh/${ntfyTopic}`, {
      method: 'POST',
      body,
      headers: {
        Title: title,
        Tags: 'brain,memo',
        Priority: 'default',
        'Content-Type': 'text/plain',
      },
    });
    if (!res.ok) {
      status = 'failed';
      errorMsg = `HTTP ${res.status}: ${await res.text()}`;
    }
  } catch (err) {
    status = 'failed';
    errorMsg = String(err);
  }

  sqlite.prepare(`
    INSERT INTO notification_log (topics_sent, question_ids, status, error_msg)
    VALUES (?, ?, ?, ?)
  `).run(
    JSON.stringify(payload.weak_topics.map((t) => t.topic)),
    JSON.stringify(payload.questions.map((q) => q.id)),
    status,
    errorMsg
  );

  if (status === 'failed') return { ok: false, error: errorMsg ?? 'Unknown error' };
  return { ok: true };
}
