import { supabaseAdmin } from '../config/supabase';

type ReminderType = 't3' | 't1' | 't0';

/**
 * Schedule reminders for a trial based on its end_date and the user's preferences.
 * Creates reminder records in the DB for T-3, T-1, and optionally T-0.
 */
export async function scheduleReminders(trialId: string, userId: string) {
  // Fetch trial and user data
  const [trialResult, userResult] = await Promise.all([
    supabaseAdmin.from('trials').select('*').eq('id', trialId).single(),
    supabaseAdmin.from('users').select('*').eq('id', userId).single(),
  ]);

  if (trialResult.error || !trialResult.data || userResult.error || !userResult.data) {
    console.error('Failed to fetch trial or user for reminder scheduling:', trialResult.error, userResult.error);
    return;
  }

  const trial = trialResult.data;
  const user = userResult.data;

  if (trial.status !== 'active') return;

  const endDate = new Date(trial.end_date + 'T00:00:00Z');
  const now = new Date();

  const remindersToCreate: Array<{
    trial_id: string;
    user_id: string;
    reminder_type: ReminderType;
    scheduled_for: string;
    channel: string;
  }> = [];

  const reminderConfigs: Array<{ type: ReminderType; daysBefore: number; enabled: boolean }> = [
    { type: 't3', daysBefore: 3, enabled: trial.remind_t3 },
    { type: 't1', daysBefore: 1, enabled: trial.remind_t1 },
    { type: 't0', daysBefore: 0, enabled: trial.remind_t0 },
  ];

  for (const config of reminderConfigs) {
    if (!config.enabled) continue;

    const reminderDate = new Date(endDate);
    reminderDate.setUTCDate(reminderDate.getUTCDate() - config.daysBefore);

    // Set to user's preferred notification time
    const [hours, minutes] = (user.notify_time || '09:00').split(':').map(Number);
    reminderDate.setUTCHours(hours, minutes, 0, 0);

    // Adjust for user timezone offset (simplified — production should use a proper tz library)
    // For now, store the time as-is. The cron job will handle timezone-aware delivery.

    // Skip if reminder date is in the past
    if (reminderDate <= now) continue;

    // Create push reminder
    if (user.notify_push) {
      remindersToCreate.push({
        trial_id: trialId,
        user_id: userId,
        reminder_type: config.type,
        scheduled_for: reminderDate.toISOString(),
        channel: 'push',
      });
    }

    // Create email reminder
    if (user.notify_email) {
      remindersToCreate.push({
        trial_id: trialId,
        user_id: userId,
        reminder_type: config.type,
        scheduled_for: reminderDate.toISOString(),
        channel: 'email',
      });
    }
  }

  if (remindersToCreate.length === 0) return;

  const { error } = await supabaseAdmin
    .from('reminders')
    .upsert(remindersToCreate, { onConflict: 'trial_id,reminder_type,channel' });

  if (error) {
    console.error('Failed to create reminders:', error);
  }
}

/**
 * Cancel all pending reminders for a trial.
 */
export async function cancelReminders(trialId: string) {
  const { error } = await supabaseAdmin
    .from('reminders')
    .update({ status: 'cancelled' })
    .eq('trial_id', trialId)
    .eq('status', 'pending');

  if (error) {
    console.error('Failed to cancel reminders:', error);
  }
}

/**
 * Process due reminders. Called by the cron job.
 * Finds all pending reminders where scheduled_for <= now and dispatches them.
 */
export async function processDueReminders() {
  const now = new Date().toISOString();

  const { data: dueReminders, error } = await supabaseAdmin
    .from('reminders')
    .select(`
      *,
      trial:trials(service_name, end_date, cancellation_url),
      user:users(email, display_name, expo_push_token, fcm_token)
    `)
    .eq('status', 'pending')
    .lte('scheduled_for', now)
    .limit(100);

  if (error || !dueReminders) {
    console.error('Failed to fetch due reminders:', error);
    return;
  }

  for (const reminder of dueReminders) {
    try {
      const trial = reminder.trial as any;
      const user = reminder.user as any;

      if (!trial || !user) {
        await markReminderFailed(reminder.id, 'Missing trial or user data');
        continue;
      }

      const daysLeft = reminder.reminder_type === 't3' ? 3 : reminder.reminder_type === 't1' ? 1 : 0;
      const message = buildReminderMessage(trial.service_name, daysLeft, trial.cancellation_url);

      if (reminder.channel === 'push') {
        await sendPushNotification(user.expo_push_token || user.fcm_token, message, reminder.trial_id);
      } else if (reminder.channel === 'email') {
        await sendEmailNotification(user.email, message);
      }

      await supabaseAdmin
        .from('reminders')
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('id', reminder.id);

    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unknown error';
      await markReminderFailed(reminder.id, errMsg);
    }
  }

  console.log(`Processed ${dueReminders.length} due reminders`);
}

/**
 * Auto-expire trials that have passed their end date.
 */
export async function expireTrials() {
  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabaseAdmin
    .from('trials')
    .update({ status: 'expired', status_changed_at: new Date().toISOString() })
    .eq('status', 'active')
    .lt('end_date', today)
    .select('id');

  if (error) {
    console.error('Failed to expire trials:', error);
    return;
  }

  if (data && data.length > 0) {
    console.log(`Auto-expired ${data.length} trials`);
  }
}

async function markReminderFailed(reminderId: string, errorMessage: string) {
  await supabaseAdmin
    .from('reminders')
    .update({ status: 'failed', error_message: errorMessage })
    .eq('id', reminderId);
}

function buildReminderMessage(serviceName: string, daysLeft: number, cancellationUrl: string | null) {
  const urgency = daysLeft === 0 ? 'TODAY' : `in ${daysLeft} day${daysLeft > 1 ? 's' : ''}`;
  const title = `${serviceName} trial ends ${urgency}`;
  const body = cancellationUrl
    ? `Your free trial expires ${urgency}. Cancel now to avoid being charged.`
    : `Your free trial expires ${urgency}. Don't forget to cancel if you don't want to be charged.`;

  return { title, body, cancellationUrl };
}

async function sendPushNotification(
  token: string | null,
  message: { title: string; body: string; cancellationUrl: string | null },
  trialId?: string
) {
  if (!token) {
    throw new Error('No push token available');
  }

  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Accept-encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: token,
      sound: 'default',
      title: message.title,
      body: message.body,
      data: {
        trialId,
        cancellationUrl: message.cancellationUrl,
      },
    }),
  });

  const result = (await response.json()) as { data?: { status?: string; message?: string } };
  if (result.data?.status === 'error') {
    throw new Error(result.data.message || 'Push send failed');
  }

  console.log(`[PUSH] Sent to ${token.slice(0, 25)}... | ${message.title}`);
}

// Placeholder for email notification delivery — implement with SendGrid or Resend
async function sendEmailNotification(
  email: string,
  message: { title: string; body: string; cancellationUrl: string | null }
) {
  // TODO: Implement with SendGrid or Resend
  console.log(`[EMAIL] To: ${email} | ${message.title} | ${message.body}`);
}
