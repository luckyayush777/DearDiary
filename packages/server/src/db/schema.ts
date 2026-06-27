import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const dsaQuestions = sqliteTable('dsa_questions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  url: text('url'),
  topic: text('topic').notNull(),
  difficulty: text('difficulty', { enum: ['Easy', 'Medium', 'Hard'] }).notNull(),
  notes: text('notes'),
  added_at: integer('added_at').notNull().default(sql`(unixepoch())`),
  is_active: integer('is_active').notNull().default(1),
});

export const reviewSessions = sqliteTable('review_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  question_id: integer('question_id').notNull().references(() => dsaQuestions.id),
  reviewed_at: integer('reviewed_at').notNull().default(sql`(unixepoch())`),
  outcome: text('outcome', { enum: ['solved', 'struggled', 'failed'] }).notNull(),
  time_taken: integer('time_taken'),
  notes: text('notes'),
});

export const notificationLog = sqliteTable('notification_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sent_at: integer('sent_at').notNull().default(sql`(unixepoch())`),
  topics_sent: text('topics_sent').notNull(),
  question_ids: text('question_ids').notNull(),
  status: text('status', { enum: ['success', 'failed'] }).notNull(),
  error_msg: text('error_msg'),
});

export const projects = sqliteTable('projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  description: text('description'),
  repo_url: text('repo_url'),
  status: text('status', { enum: ['active', 'paused', 'completed'] }).notNull().default('active'),
  created_at: integer('created_at').notNull().default(sql`(unixepoch())`),
  color: text('color').notNull().default('#6366f1'),
});

export const projectEntries = sqliteTable('project_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  project_id: integer('project_id').notNull().references(() => projects.id),
  logged_at: integer('logged_at').notNull().default(sql`(unixepoch())`),
  summary: text('summary').notNull(),
  time_spent: integer('time_spent'),
  mood: text('mood', { enum: ['great', 'okay', 'blocked'] }),
});

export const notes = sqliteTable('notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  content: text('content').notNull(),
  tags: text('tags').notNull().default('[]'),
  created_at: integer('created_at').notNull().default(sql`(unixepoch())`),
  updated_at: integer('updated_at').notNull().default(sql`(unixepoch())`),
});

export const config = sqliteTable('config', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const visualisations = sqliteTable('visualisations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull().default('Untitled'),
  tree_json: text('tree_json').notNull(),
  question_id: integer('question_id').references(() => dsaQuestions.id),
  created_at: integer('created_at').notNull().default(sql`(unixepoch())`),
  updated_at: integer('updated_at').notNull().default(sql`(unixepoch())`),
});
