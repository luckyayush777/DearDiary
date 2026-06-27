import { db, sqlite } from '../db/client.js';

function getConfig(key: string): string {
  const row = sqlite.prepare('SELECT value FROM config WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value ?? '';
}

export interface WeakTopicQuestion {
  id: number;
  title: string;
  url: string | null;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  last_outcome: 'solved' | 'struggled' | 'failed' | null;
}

export interface TopicStat {
  topic: string;
  solve_rate: number | null;
  total_questions: number;
  reviews_in_window: number;
}

export interface NotificationPayload {
  questions: WeakTopicQuestion[];
  weak_topics: Array<{ topic: string; solve_rate: number | null }>;
}

export function getTopicStats(): TopicStat[] {
  const windowDays = parseInt(getConfig('weak_topic_window_days') || '14');
  const windowStart = Math.floor(Date.now() / 1000) - windowDays * 86400;

  const rows = sqlite.prepare(`
    SELECT
      q.topic,
      COUNT(DISTINCT q.id) AS total_questions,
      COUNT(r.id) AS reviews_in_window,
      SUM(CASE WHEN r.outcome = 'solved' THEN 1 ELSE 0 END) AS solved_count
    FROM dsa_questions q
    LEFT JOIN review_sessions r
      ON r.question_id = q.id AND r.reviewed_at > ?
    WHERE q.is_active = 1
    GROUP BY q.topic
    ORDER BY q.topic
  `).all(windowStart) as Array<{
    topic: string;
    total_questions: number;
    reviews_in_window: number;
    solved_count: number;
  }>;

  return rows.map((r) => ({
    topic: r.topic,
    total_questions: r.total_questions,
    reviews_in_window: r.reviews_in_window,
    solve_rate: r.reviews_in_window === 0 ? null : r.solved_count / r.reviews_in_window,
  }));
}

export function getNotificationPayload(): NotificationPayload {
  const windowDays = parseInt(getConfig('weak_topic_window_days') || '14');
  const threshold = parseFloat(getConfig('weak_topic_threshold') || '0.5');
  const questionsPerDay = parseInt(getConfig('questions_per_day') || '5');
  const windowStart = Math.floor(Date.now() / 1000) - windowDays * 86400;
  const oneDayAgo = Math.floor(Date.now() / 1000) - 86400;

  const topicStats = getTopicStats();

  // Sort: null (unreviewed) first, then by solve_rate ascending
  const sortedTopics = [...topicStats].sort((a, b) => {
    if (a.solve_rate === null && b.solve_rate === null) return 0;
    if (a.solve_rate === null) return -1;
    if (b.solve_rate === null) return 1;
    return a.solve_rate - b.solve_rate;
  });

  const weakTopics = sortedTopics.filter(
    (t) => t.solve_rate === null || t.solve_rate < threshold
  );

  const selectedIds = new Set<number>();
  const questions: WeakTopicQuestion[] = [];

  const pickFromTopic = (topic: string, limit: number) => {
    const candidates = sqlite.prepare(`
      SELECT
        q.id, q.title, q.url, q.topic, q.difficulty,
        MAX(r.reviewed_at) AS last_reviewed_at,
        (
          SELECT rs2.outcome FROM review_sessions rs2
          WHERE rs2.question_id = q.id
          ORDER BY rs2.reviewed_at DESC LIMIT 1
        ) AS last_outcome
      FROM dsa_questions q
      LEFT JOIN review_sessions r ON r.question_id = q.id
      WHERE q.topic = ? AND q.is_active = 1
      GROUP BY q.id
      HAVING last_reviewed_at IS NULL OR last_reviewed_at <= ?
      ORDER BY last_reviewed_at ASC NULLS FIRST
    `).all(topic, oneDayAgo) as Array<{
      id: number; title: string; url: string | null; topic: string;
      difficulty: 'Easy' | 'Medium' | 'Hard'; last_reviewed_at: number | null;
      last_outcome: 'solved' | 'struggled' | 'failed' | null;
    }>;

    let taken = 0;
    for (const q of candidates) {
      if (taken >= limit || questions.length >= questionsPerDay) break;
      if (selectedIds.has(q.id)) continue;
      selectedIds.add(q.id);
      questions.push({
        id: q.id,
        title: q.title,
        url: q.url,
        topic: q.topic,
        difficulty: q.difficulty,
        last_outcome: q.last_outcome,
      });
      taken++;
    }
  };

  // Pick from weak topics first (up to 2 per topic)
  for (const t of weakTopics) {
    if (questions.length >= questionsPerDay) break;
    const slots = Math.min(2, questionsPerDay - questions.length);
    pickFromTopic(t.topic, slots);
  }

  // Fallback: fill from any topic
  if (questions.length < questionsPerDay) {
    const allTopics = topicStats.map((t) => t.topic);
    for (const topic of allTopics) {
      if (questions.length >= questionsPerDay) break;
      const slots = questionsPerDay - questions.length;
      pickFromTopic(topic, slots);
    }
  }

  return {
    questions,
    weak_topics: weakTopics.map((t) => ({ topic: t.topic, solve_rate: t.solve_rate })),
  };
}
