import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { runMigrations } from './db/migrate.js';
import { armScheduler } from './services/scheduler.js';
import dsaRoutes from './routes/dsa.js';
import projectRoutes from './routes/projects.js';
import noteRoutes from './routes/notes.js';
import statsRoutes from './routes/stats.js';
import notificationRoutes from './routes/notifications.js';
import configRoutes from './routes/config.js';
import visualiserRoutes from './routes/visualiser.js';

runMigrations();

const app = new Hono();

app.use('/api/*', cors({
  origin: ['http://localhost:5173', 'http://localhost:4173'],
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type'],
}));

app.route('/api/dsa', dsaRoutes);
app.route('/api/projects', projectRoutes);
app.route('/api/notes', noteRoutes);
app.route('/api/stats', statsRoutes);
app.route('/api/notifications', notificationRoutes);
app.route('/api/config', configRoutes);
app.route('/api/visualiser', visualiserRoutes);

// Serve built client in production
app.use('/*', serveStatic({ root: '../client/dist' }));

const PORT = parseInt(process.env.PORT ?? '3001');

serve({ fetch: app.fetch, port: PORT }, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  armScheduler();
});
