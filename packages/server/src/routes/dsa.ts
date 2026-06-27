import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db } from '../db/client.js';
import { dsaQuestions, reviewSessions } from '../db/schema.js';
import { eq, desc, and, like, sql } from 'drizzle-orm';

const router = new Hono();

const questionSchema = z.object({
  title: z.string().min(1),
  url: z.string().url().optional().nullable(),
  topic: z.string().min(1),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  notes: z.string().optional().nullable(),
});

const reviewSchema = z.object({
  question_id: z.number().int().positive(),
  outcome: z.enum(['solved', 'struggled', 'failed']),
  time_taken: z.number().int().positive().optional().nullable(),
  notes: z.string().optional().nullable(),
});

// GET /questions
router.get('/questions', async (c) => {
  const { topic, difficulty, search } = c.req.query();

  const conditions = [eq(dsaQuestions.is_active, 1)];
  if (topic) conditions.push(eq(dsaQuestions.topic, topic));
  if (difficulty) conditions.push(eq(dsaQuestions.difficulty, difficulty as 'Easy' | 'Medium' | 'Hard'));
  if (search) conditions.push(like(dsaQuestions.title, `%${search}%`));

  const questions = await db
    .select({
      id: dsaQuestions.id,
      title: dsaQuestions.title,
      url: dsaQuestions.url,
      topic: dsaQuestions.topic,
      difficulty: dsaQuestions.difficulty,
      notes: dsaQuestions.notes,
      added_at: dsaQuestions.added_at,
      is_active: dsaQuestions.is_active,
      last_reviewed_at: sql<number | null>`(
        SELECT MAX(rs.reviewed_at) FROM review_sessions rs WHERE rs.question_id = ${dsaQuestions.id}
      )`,
      last_outcome: sql<string | null>`(
        SELECT rs.outcome FROM review_sessions rs WHERE rs.question_id = ${dsaQuestions.id}
        ORDER BY rs.reviewed_at DESC LIMIT 1
      )`,
      total_reviews: sql<number>`(
        SELECT COUNT(*) FROM review_sessions rs WHERE rs.question_id = ${dsaQuestions.id}
      )`,
    })
    .from(dsaQuestions)
    .where(and(...conditions))
    .orderBy(desc(dsaQuestions.added_at));

  return c.json(questions);
});

// GET /questions/:id
router.get('/questions/:id', async (c) => {
  const id = parseInt(c.req.param('id'));
  const [question] = await db
    .select()
    .from(dsaQuestions)
    .where(and(eq(dsaQuestions.id, id), eq(dsaQuestions.is_active, 1)));
  if (!question) return c.json({ error: 'Not found' }, 404);
  return c.json(question);
});

// POST /questions
router.post('/questions', zValidator('json', questionSchema), async (c) => {
  const body = c.req.valid('json');
  const [question] = await db.insert(dsaQuestions).values(body).returning();
  return c.json(question, 201);
});

// PUT /questions/:id
router.put('/questions/:id', zValidator('json', questionSchema.partial()), async (c) => {
  const id = parseInt(c.req.param('id'));
  const body = c.req.valid('json');
  const [question] = await db
    .update(dsaQuestions)
    .set(body)
    .where(and(eq(dsaQuestions.id, id), eq(dsaQuestions.is_active, 1)))
    .returning();
  if (!question) return c.json({ error: 'Not found' }, 404);
  return c.json(question);
});

// DELETE /questions/:id (soft delete)
router.delete('/questions/:id', async (c) => {
  const id = parseInt(c.req.param('id'));
  await db
    .update(dsaQuestions)
    .set({ is_active: 0 })
    .where(eq(dsaQuestions.id, id));
  return c.json({ ok: true });
});

// GET /reviews
router.get('/reviews', async (c) => {
  const { question_id, limit } = c.req.query();
  const conditions = [];
  if (question_id) conditions.push(eq(reviewSessions.question_id, parseInt(question_id)));

  const reviews = await db
    .select()
    .from(reviewSessions)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(reviewSessions.reviewed_at))
    .limit(limit ? parseInt(limit) : 100);

  return c.json(reviews);
});

// POST /reviews
router.post('/reviews', zValidator('json', reviewSchema), async (c) => {
  const body = c.req.valid('json');
  const [review] = await db.insert(reviewSessions).values(body).returning();
  return c.json(review, 201);
});

// GET /topics — distinct list of topics for autocomplete
router.get('/topics', async (c) => {
  const rows = await db
    .selectDistinct({ topic: dsaQuestions.topic })
    .from(dsaQuestions)
    .where(eq(dsaQuestions.is_active, 1))
    .orderBy(dsaQuestions.topic);
  return c.json(rows.map((r) => r.topic));
});

export default router;
