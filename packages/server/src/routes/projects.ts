import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db } from '../db/client.js';
import { projects, projectEntries } from '../db/schema.js';
import { eq, desc, sql } from 'drizzle-orm';

const router = new Hono();

const projectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  repo_url: z.string().url().optional().nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  status: z.enum(['active', 'paused', 'completed']).optional(),
});

const entrySchema = z.object({
  summary: z.string().min(1),
  time_spent: z.number().int().positive().optional().nullable(),
  mood: z.enum(['great', 'okay', 'blocked']).optional().nullable(),
});

// GET /projects
router.get('/', async (c) => {
  const rows = await db
    .select({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      repo_url: projects.repo_url,
      status: projects.status,
      created_at: projects.created_at,
      color: projects.color,
      entry_count: sql<number>`(SELECT COUNT(*) FROM project_entries pe WHERE pe.project_id = ${projects.id})`,
      last_logged_at: sql<number | null>`(SELECT MAX(pe.logged_at) FROM project_entries pe WHERE pe.project_id = ${projects.id})`,
    })
    .from(projects)
    .orderBy(
      sql`CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 ELSE 2 END`,
      desc(projects.created_at)
    );
  return c.json(rows);
});

// POST /projects
router.post('/', zValidator('json', projectSchema), async (c) => {
  const body = c.req.valid('json');
  const [project] = await db.insert(projects).values(body).returning();
  return c.json(project, 201);
});

// PUT /projects/:id
router.put('/:id', zValidator('json', projectSchema.partial()), async (c) => {
  const id = parseInt(c.req.param('id'));
  const body = c.req.valid('json');
  const [project] = await db.update(projects).set(body).where(eq(projects.id, id)).returning();
  if (!project) return c.json({ error: 'Not found' }, 404);
  return c.json(project);
});

// DELETE /projects/:id
router.delete('/:id', async (c) => {
  const id = parseInt(c.req.param('id'));
  await db.delete(projectEntries).where(eq(projectEntries.project_id, id));
  await db.delete(projects).where(eq(projects.id, id));
  return c.json({ ok: true });
});

// GET /projects/:id/entries
router.get('/:id/entries', async (c) => {
  const id = parseInt(c.req.param('id'));
  const entries = await db
    .select()
    .from(projectEntries)
    .where(eq(projectEntries.project_id, id))
    .orderBy(desc(projectEntries.logged_at));
  return c.json(entries);
});

// POST /projects/:id/entries
router.post('/:id/entries', zValidator('json', entrySchema), async (c) => {
  const id = parseInt(c.req.param('id'));
  const body = c.req.valid('json');
  const [entry] = await db.insert(projectEntries).values({ ...body, project_id: id }).returning();
  return c.json(entry, 201);
});

// DELETE /projects/entries/:entryId
router.delete('/entries/:entryId', async (c) => {
  const entryId = parseInt(c.req.param('entryId'));
  await db.delete(projectEntries).where(eq(projectEntries.id, entryId));
  return c.json({ ok: true });
});

export default router;
