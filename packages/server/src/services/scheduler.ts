import cron from 'node-cron';
import { sqlite } from '../db/client.js';
import { getNotificationPayload } from './weakTopicEngine.js';
import { sendNotification } from './notifier.js';

let currentJob: cron.ScheduledTask | null = null;

function getConfig(key: string): string {
  const row = sqlite.prepare('SELECT value FROM config WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value ?? '';
}

async function runDailyJob() {
  const payload = getNotificationPayload();
  if (payload.questions.length === 0) {
    console.log('Scheduler: no questions to send');
    return;
  }
  const result = await sendNotification(payload);
  if (result.ok) {
    console.log(`Scheduler: sent ${payload.questions.length} questions via ntfy.sh`);
  } else {
    console.error('Scheduler: notification failed:', result.error);
  }
}

export function armScheduler() {
  const notificationTime = getConfig('notification_time') || '08:00';
  const [hourStr, minuteStr] = notificationTime.split(':');
  const hour = parseInt(hourStr ?? '8');
  const minute = parseInt(minuteStr ?? '0');
  const cronExpr = `${minute} ${hour} * * *`;

  if (currentJob) {
    currentJob.stop();
    currentJob = null;
  }

  currentJob = cron.schedule(cronExpr, runDailyJob, { timezone: 'Asia/Kolkata' });
  console.log(`Scheduler armed: daily at ${notificationTime} IST (${cronExpr})`);
}

export function rearmScheduler() {
  armScheduler();
}

export { runDailyJob };
