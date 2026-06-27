import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db } from '../db/client.js';
import { visualisations } from '../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';

const router = new Hono();

const createSchema = z.object({
  title: z.string().min(1).default('Untitled'),
  tree_json: z.string().min(1),
  question_id: z.number().int().positive().optional().nullable(),
});

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  tree_json: z.string().min(1).optional(),
  question_id: z.number().int().positive().optional().nullable(),
});

// GET /visualiser — list all, optionally filtered by question_id
router.get('/', async (c) => {
  const { question_id } = c.req.query();
  const conditions = [];
  if (question_id) conditions.push(eq(visualisations.question_id, parseInt(question_id)));

  const rows = await db
    .select()
    .from(visualisations)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(visualisations.updated_at));

  return c.json(rows);
});

// GET /visualiser/:id
router.get('/:id', async (c) => {
  const id = parseInt(c.req.param('id'));
  const [row] = await db.select().from(visualisations).where(eq(visualisations.id, id));
  if (!row) return c.json({ error: 'Not found' }, 404);
  return c.json(row);
});

// POST /visualiser
router.post('/', zValidator('json', createSchema), async (c) => {
  const body = c.req.valid('json');
  const [row] = await db.insert(visualisations).values(body).returning();
  return c.json(row, 201);
});

// PUT /visualiser/:id
router.put('/:id', zValidator('json', updateSchema), async (c) => {
  const id = parseInt(c.req.param('id'));
  const body = c.req.valid('json');
  const [row] = await db
    .update(visualisations)
    .set({ ...body, updated_at: Math.floor(Date.now() / 1000) })
    .where(eq(visualisations.id, id))
    .returning();
  if (!row) return c.json({ error: 'Not found' }, 404);
  return c.json(row);
});

// DELETE /visualiser/:id
router.delete('/:id', async (c) => {
  const id = parseInt(c.req.param('id'));
  await db.delete(visualisations).where(eq(visualisations.id, id));
  return c.json({ ok: true });
});

export default router;
