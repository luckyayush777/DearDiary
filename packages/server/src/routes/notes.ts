import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db } from '../db/client.js';
import { notes } from '../db/schema.js';
import { eq, desc, like } from 'drizzle-orm';

const router = new Hono();

const noteSchema = z.object({
  title: z.string().min(1),
  content: z.string(),
  tags: z.array(z.string()).optional(),
});

// GET /notes
router.get('/', async (c) => {
  const { search, tag } = c.req.query();
  const conditions = [];

  if (search) conditions.push(like(notes.title, `%${search}%`));

  let rows = await db
    .select()
    .from(notes)
    .where(conditions.length ? conditions[0] : undefined)
    .orderBy(desc(notes.updated_at));

  // Parse tags and optionally filter by tag
  let result = rows.map((r) => ({
    ...r,
    tags: JSON.parse(r.tags) as string[],
  }));

  if (tag) {
    result = result.filter((r) => r.tags.includes(tag));
  }

  return c.json(result);
});

// GET /notes/:id
router.get('/:id', async (c) => {
  const id = parseInt(c.req.param('id'));
  const [note] = await db.select().from(notes).where(eq(notes.id, id));
  if (!note) return c.json({ error: 'Not found' }, 404);
  return c.json({ ...note, tags: JSON.parse(note.tags) as string[] });
});

// POST /notes
router.post('/', zValidator('json', noteSchema), async (c) => {
  const body = c.req.valid('json');
  const [note] = await db.insert(notes).values({
    title: body.title,
    content: body.content,
    tags: JSON.stringify(body.tags ?? []),
  }).returning();
  return c.json({ ...note, tags: JSON.parse(note.tags) as string[] }, 201);
});

// PUT /notes/:id
router.put('/:id', zValidator('json', noteSchema.partial()), async (c) => {
  const id = parseInt(c.req.param('id'));
  const body = c.req.valid('json');
  const now = Math.floor(Date.now() / 1000);

  const updatePayload: { updated_at: number; title?: string; content?: string; tags?: string } = { updated_at: now };
  if (body.title !== undefined) updatePayload.title = body.title;
  if (body.content !== undefined) updatePayload.content = body.content;
  if (body.tags !== undefined) updatePayload.tags = JSON.stringify(body.tags);

  const [note] = await db.update(notes).set(updatePayload).where(eq(notes.id, id)).returning();
  if (!note) return c.json({ error: 'Not found' }, 404);
  return c.json({ ...note, tags: JSON.parse(note.tags) as string[] });
});

// DELETE /notes/:id
router.delete('/:id', async (c) => {
  const id = parseInt(c.req.param('id'));
  await db.delete(notes).where(eq(notes.id, id));
  return c.json({ ok: true });
});

export default router;
