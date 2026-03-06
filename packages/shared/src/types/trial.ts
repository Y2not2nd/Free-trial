export type TrialStatus = 'active' | 'cancelled' | 'converted' | 'expired' | 'kept';

export type TrialSource =
  | 'manual'
  | 'extension_auto'
  | 'extension_manual'
  | 'screenshot'
  | 'share'
  | 'web';

export type BillingCycle = 'weekly' | 'monthly' | 'yearly';

export type ServiceCategory =
  | 'streaming'
  | 'productivity'
  | 'dev_tools'
  | 'finance'
  | 'health'
  | 'education'
  | 'other';

export type ReminderType = 't3' | 't1' | 't0';
export type ReminderChannel = 'push' | 'email';
export type ReminderStatus = 'pending' | 'sent' | 'failed' | 'cancelled';

export interface Trial {
  id: string;
  user_id: string;
  service_name: string;
  service_domain: string | null;
  service_icon_url: string | null;
  category: ServiceCategory;
  start_date: string; // ISO date YYYY-MM-DD
  end_date: string;   // ISO date YYYY-MM-DD
  cost_after_trial: number | null;
  currency: string;
  billing_cycle: BillingCycle | null;
  cancellation_url: string | null;
  status: TrialStatus;
  status_changed_at: string | null;
  source: TrialSource;
  source_url: string | null;
  platform: string | null;
  notes: string | null;
  remind_t3: boolean;
  remind_t1: boolean;
  remind_t0: boolean;
  detection_confidence: number | null;
  extracted_text: string | null;
  screenshot_ref: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTrialInput {
  service_name: string;
  service_domain?: string;
  category?: ServiceCategory;
  start_date: string;
  end_date: string;
  cost_after_trial?: number;
  currency?: string;
  billing_cycle?: BillingCycle;
  cancellation_url?: string;
  source?: TrialSource;
  source_url?: string;
  platform?: string;
  notes?: string;
  remind_t3?: boolean;
  remind_t1?: boolean;
  remind_t0?: boolean;
  detection_confidence?: number;
  extracted_text?: string;
  screenshot_ref?: string;
}

export interface UpdateTrialInput {
  service_name?: string;
  service_domain?: string;
  category?: ServiceCategory;
  start_date?: string;
  end_date?: string;
  cost_after_trial?: number | null;
  currency?: string;
  billing_cycle?: BillingCycle | null;
  cancellation_url?: string | null;
  status?: TrialStatus;
  notes?: string | null;
  remind_t3?: boolean;
  remind_t1?: boolean;
  remind_t0?: boolean;
}

export interface Reminder {
  id: string;
  trial_id: string;
  user_id: string;
  reminder_type: ReminderType;
  scheduled_for: string;
  sent_at: string | null;
  channel: ReminderChannel;
  status: ReminderStatus;
  error_message: string | null;
  created_at: string;
}

export interface KnownService {
  id: string;
  name: string;
  domain: string;
  alternate_domains: string[];
  icon_url: string | null;
  default_trial_days: number | null;
  cancellation_url: string | null;
  category: ServiceCategory;
  detection_hints: Record<string, unknown> | null;
}

export interface User {
  id: string;
  email: string;
  display_name: string | null;
  timezone: string;
  notify_time: string; // HH:MM
  notify_push: boolean;
  notify_email: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserPreferencesInput {
  display_name?: string;
  timezone?: string;
  notify_time?: string;
  notify_push?: boolean;
  notify_email?: boolean;
}
