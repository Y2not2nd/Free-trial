import { processDueReminders, expireTrials } from './reminder-engine';

const REMINDER_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes
const EXPIRE_CHECK_INTERVAL = 60 * 60 * 1000;   // 1 hour

let reminderTimer: NodeJS.Timeout | null = null;
let expireTimer: NodeJS.Timeout | null = null;

export function startCronJobs() {
  console.log('Starting cron jobs...');

  // Process due reminders every 5 minutes
  reminderTimer = setInterval(async () => {
    try {
      await processDueReminders();
    } catch (err) {
      console.error('Reminder cron error:', err);
    }
  }, REMINDER_CHECK_INTERVAL);

  // Auto-expire trials every hour
  expireTimer = setInterval(async () => {
    try {
      await expireTrials();
    } catch (err) {
      console.error('Expire cron error:', err);
    }
  }, EXPIRE_CHECK_INTERVAL);

  // Run both immediately on startup
  processDueReminders().catch(err => console.error('Initial reminder run error:', err));
  expireTrials().catch(err => console.error('Initial expire run error:', err));
}

export function stopCronJobs() {
  if (reminderTimer) clearInterval(reminderTimer);
  if (expireTimer) clearInterval(expireTimer);
  console.log('Cron jobs stopped.');
}
