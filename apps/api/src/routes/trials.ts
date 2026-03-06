import { Router, Response } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { scheduleReminders, cancelReminders } from '../workers/reminder-engine';

const router = Router();

const createTrialSchema = z.object({
  service_name: z.string().min(1).max(200),
  service_domain: z.string().max(200).optional(),
  category: z.enum(['streaming', 'productivity', 'dev_tools', 'finance', 'health', 'education', 'other']).default('other'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cost_after_trial: z.number().min(0).optional(),
  currency: z.string().length(3).default('USD'),
  billing_cycle: z.enum(['weekly', 'monthly', 'yearly']).optional(),
  cancellation_url: z.string().url().optional(),
  source: z.enum(['manual', 'extension_auto', 'extension_manual', 'screenshot', 'share', 'web']).default('manual'),
  source_url: z.string().url().optional(),
  platform: z.string().max(50).optional(),
  notes: z.string().max(2000).optional(),
  remind_t3: z.boolean().default(true),
  remind_t1: z.boolean().default(true),
  remind_t0: z.boolean().default(false),
  detection_confidence: z.number().min(0).max(1).optional(),
  extracted_text: z.string().max(5000).optional(),
  screenshot_ref: z.string().max(500).optional(),
}).refine(data => data.end_date >= data.start_date, {
  message: 'end_date must be on or after start_date',
  path: ['end_date'],
});

const updateTrialSchema = z.object({
  service_name: z.string().min(1).max(200).optional(),
  service_domain: z.string().max(200).nullable().optional(),
  category: z.enum(['streaming', 'productivity', 'dev_tools', 'finance', 'health', 'education', 'other']).optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  cost_after_trial: z.number().min(0).nullable().optional(),
  currency: z.string().length(3).optional(),
  billing_cycle: z.enum(['weekly', 'monthly', 'yearly']).nullable().optional(),
  cancellation_url: z.string().url().nullable().optional(),
  status: z.enum(['active', 'cancelled', 'converted', 'expired', 'kept']).optional(),
  notes: z.string().max(2000).nullable().optional(),
  remind_t3: z.boolean().optional(),
  remind_t1: z.boolean().optional(),
  remind_t0: z.boolean().optional(),
});

// GET /api/trials - List trials for current user
router.get('/', requireAuth, async (req, res: Response) => {
  const { userId } = req as AuthenticatedRequest;
  const { status, category, source, search, sort_by, sort_order, page, per_page } = req.query;

  const pageNum = Math.max(1, parseInt(page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(per_page as string) || 20));
  const offset = (pageNum - 1) * limit;

  let query = supabaseAdmin
    .from('trials')
    .select('*', { count: 'exact' })
    .eq('user_id', userId);

  if (status) query = query.eq('status', status);
  if (category) query = query.eq('category', category);
  if (source) query = query.eq('source', source);
  if (search) query = query.ilike('service_name', `%${search}%`);

  const sortField = (sort_by as string) || 'end_date';
  const sortAsc = (sort_order as string) === 'desc' ? false : true;
  query = query.order(sortField, { ascending: sortAsc });

  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    res.status(500).json({ data: null, error: { code: 'DB_ERROR', message: error.message } });
    return;
  }

  res.json({ data, total: count || 0, page: pageNum, per_page: limit });
});

// GET /api/trials/:id - Get single trial
router.get('/:id', requireAuth, async (req, res: Response) => {
  const { userId } = req as AuthenticatedRequest;

  const { data, error } = await supabaseAdmin
    .from('trials')
    .select('*')
    .eq('id', req.params.id)
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    res.status(404).json({ data: null, error: { code: 'NOT_FOUND', message: 'Trial not found' } });
    return;
  }

  res.json({ data, error: null });
});

// POST /api/trials - Create trial
router.post('/', requireAuth, validate(createTrialSchema), async (req, res: Response) => {
  const { userId } = req as AuthenticatedRequest;

  // Auto-fill from known services if domain matches
  let enrichedBody = { ...req.body };
  if (enrichedBody.service_domain) {
    const { data: knownService } = await supabaseAdmin
      .from('known_services')
      .select('*')
      .eq('domain', enrichedBody.service_domain)
      .single();

    if (knownService) {
      if (!enrichedBody.cancellation_url && knownService.cancellation_url) {
        enrichedBody.cancellation_url = knownService.cancellation_url;
      }
      if (!enrichedBody.category || enrichedBody.category === 'other') {
        enrichedBody.category = knownService.category;
      }
    }
  }

  const { data, error } = await supabaseAdmin
    .from('trials')
    .insert({ ...enrichedBody, user_id: userId })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      res.status(409).json({ data: null, error: { code: 'DUPLICATE', message: 'A trial for this service with the same end date already exists' } });
      return;
    }
    res.status(500).json({ data: null, error: { code: 'DB_ERROR', message: error.message } });
    return;
  }

  // Schedule reminders for the new trial
  await scheduleReminders(data.id, userId);

  res.status(201).json({ data, error: null });
});

// PATCH /api/trials/:id - Update trial
router.patch('/:id', requireAuth, validate(updateTrialSchema), async (req, res: Response) => {
  const { userId } = req as AuthenticatedRequest;
  const updates = { ...req.body };

  // If status is changing to non-active, set status_changed_at
  if (updates.status && updates.status !== 'active') {
    updates.status_changed_at = new Date().toISOString();
  }

  const { data, error } = await supabaseAdmin
    .from('trials')
    .update(updates)
    .eq('id', req.params.id)
    .eq('user_id', userId)
    .select()
    .single();

  if (error || !data) {
    res.status(404).json({ data: null, error: { code: 'NOT_FOUND', message: 'Trial not found' } });
    return;
  }

  // Reschedule reminders if end_date, status, or reminder prefs changed
  if (updates.end_date || updates.status || updates.remind_t3 !== undefined || updates.remind_t1 !== undefined || updates.remind_t0 !== undefined) {
    await cancelReminders(data.id);
    if (data.status === 'active') {
      await scheduleReminders(data.id, userId);
    }
  }

  res.json({ data, error: null });
});

// DELETE /api/trials/:id - Delete trial
router.delete('/:id', requireAuth, async (req, res: Response) => {
  const { userId } = req as AuthenticatedRequest;

  const { error } = await supabaseAdmin
    .from('trials')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', userId);

  if (error) {
    res.status(500).json({ data: null, error: { code: 'DB_ERROR', message: error.message } });
    return;
  }

  res.status(204).send();
});

export default router;
