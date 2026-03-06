-- FreeTR Initial Schema
-- Run against Supabase PostgreSQL

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email           TEXT UNIQUE NOT NULL,
  display_name    TEXT,
  timezone        TEXT NOT NULL DEFAULT 'UTC',
  notify_time     TIME NOT NULL DEFAULT '09:00',
  notify_push     BOOLEAN NOT NULL DEFAULT true,
  notify_email    BOOLEAN NOT NULL DEFAULT false,
  expo_push_token TEXT,
  fcm_token       TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trials table
CREATE TABLE public.trials (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  service_name         TEXT NOT NULL,
  service_domain       TEXT,
  service_icon_url     TEXT,
  category             TEXT NOT NULL DEFAULT 'other',
  start_date           DATE NOT NULL,
  end_date             DATE NOT NULL,
  cost_after_trial     DECIMAL(10,2),
  currency             TEXT NOT NULL DEFAULT 'USD',
  billing_cycle        TEXT,
  cancellation_url     TEXT,
  status               TEXT NOT NULL DEFAULT 'active',
  status_changed_at    TIMESTAMPTZ,
  source               TEXT NOT NULL DEFAULT 'manual',
  source_url           TEXT,
  platform             TEXT,
  notes                TEXT,
  remind_t3            BOOLEAN NOT NULL DEFAULT true,
  remind_t1            BOOLEAN NOT NULL DEFAULT true,
  remind_t0            BOOLEAN NOT NULL DEFAULT false,
  detection_confidence DECIMAL(3,2),
  extracted_text       TEXT,
  screenshot_ref       TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT trials_status_check CHECK (status IN ('active', 'cancelled', 'converted', 'expired', 'kept')),
  CONSTRAINT trials_source_check CHECK (source IN ('manual', 'extension_auto', 'extension_manual', 'screenshot', 'share', 'web')),
  CONSTRAINT trials_category_check CHECK (category IN ('streaming', 'productivity', 'dev_tools', 'finance', 'health', 'education', 'other')),
  CONSTRAINT trials_end_after_start CHECK (end_date >= start_date),
  UNIQUE(user_id, service_name, end_date)
);

CREATE INDEX idx_trials_user_status ON public.trials(user_id, status);
CREATE INDEX idx_trials_end_date ON public.trials(end_date) WHERE status = 'active';
CREATE INDEX idx_trials_user_id ON public.trials(user_id);

-- Reminders table
CREATE TABLE public.reminders (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id      UUID NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reminder_type TEXT NOT NULL,
  scheduled_for TIMESTAMPTZ NOT NULL,
  sent_at       TIMESTAMPTZ,
  channel       TEXT NOT NULL DEFAULT 'push',
  status        TEXT NOT NULL DEFAULT 'pending',
  error_message TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT reminders_type_check CHECK (reminder_type IN ('t3', 't1', 't0')),
  CONSTRAINT reminders_channel_check CHECK (channel IN ('push', 'email')),
  CONSTRAINT reminders_status_check CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  UNIQUE(trial_id, reminder_type, channel)
);

CREATE INDEX idx_reminders_pending ON public.reminders(scheduled_for) WHERE status = 'pending';
CREATE INDEX idx_reminders_trial ON public.reminders(trial_id);

-- Known services table
CREATE TABLE public.known_services (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name               TEXT NOT NULL,
  domain             TEXT UNIQUE NOT NULL,
  alternate_domains  TEXT[] DEFAULT '{}',
  icon_url           TEXT,
  default_trial_days INTEGER,
  cancellation_url   TEXT,
  category           TEXT NOT NULL DEFAULT 'other',
  detection_hints    JSONB,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_known_services_domain ON public.known_services(domain);

-- OCR requests audit table
CREATE TABLE public.ocr_requests (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  image_hash     TEXT NOT NULL,
  extracted_text TEXT,
  parsed_result  JSONB,
  confidence     DECIMAL(3,2),
  source         TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ocr_user_date ON public.ocr_requests(user_id, created_at);

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trials_updated_at
  BEFORE UPDATE ON public.trials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Row Level Security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ocr_requests ENABLE ROW LEVEL SECURITY;

-- Users can only access their own data
CREATE POLICY users_own_data ON public.users
  FOR ALL USING (auth.uid() = id);

CREATE POLICY trials_own_data ON public.trials
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY reminders_own_data ON public.reminders
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY ocr_own_data ON public.ocr_requests
  FOR ALL USING (auth.uid() = user_id);

-- Known services are readable by all authenticated users
ALTER TABLE public.known_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY known_services_read ON public.known_services
  FOR SELECT USING (auth.role() = 'authenticated');
