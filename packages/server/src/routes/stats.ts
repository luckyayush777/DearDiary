import { Hono } from 'hono';
import { sqlite } from '../db/client.js';
import { getTopicStats } from '../services/weakTopicEngine.js';

const router = new Hono();

// GET /stats/topics
router.get('/topics', (c) => {
  const stats = getTopicStats();
  const threshold = parseFloat(
    (sqlite.prepare('SELECT value FROM config WHERE key = ?').get('weak_topic_threshold') as { value: string } | undefined)?.value ?? '0.5'
  );
  return c.json(stats.map((s) => ({ ...s, is_weak: s.solve_rate === null || s.solve_rate < threshold })));
});

// GET /stats/overview
router.get('/overview', (c) => {
  const now = Math.floor(Date.now() / 1000);
  const todayStart = now - (now % 86400); // start of current UTC day

  const totalQuestions = (sqlite.prepare(
    'SELECT COUNT(*) as n FROM dsa_questions WHERE is_active = 1'
  ).get() as { n: number }).n;

  const reviewedToday = (sqlite.prepare(
    'SELECT COUNT(DISTINCT question_id) as n FROM review_sessions WHERE reviewed_at >= ?'
  ).get(todayStart) as { n: number }).n;

  const thirtyDaysAgo = now - 30 * 86400;
  const rateRow = sqlite.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN outcome = 'solved' THEN 1 ELSE 0 END) as solved
    FROM review_sessions WHERE reviewed_at >= ?
  `).get(thirtyDaysAgo) as { total: number; solved: number };

  const solveRate30d = rateRow.total === 0 ? 0 : rateRow.solved / rateRow.total;

  // Streak: count consecutive days (backwards from today) with at least one review
  const days = sqlite.prepare(`
    SELECT DISTINCT (reviewed_at / 86400) as day
    FROM review_sessions
    ORDER BY day DESC
  `).all() as Array<{ day: number }>;

  let streak = 0;
  const todayDay = Math.floor(now / 86400);
  for (let i = 0; i < days.length; i++) {
    const expectedDay = todayDay - i;
    if (days[i].day === expectedDay) streak++;
    else break;
  }

  return c.json({ total_questions: totalQuestions, reviewed_today: reviewedToday, solve_rate_30d: solveRate30d, streak_days: streak });
});

export default router;
