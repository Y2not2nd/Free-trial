import { Router, Response } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

const updatePreferencesSchema = z.object({
  display_name: z.string().max(100).optional(),
  timezone: z.string().max(100).optional(),
  notify_time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  notify_push: z.boolean().optional(),
  notify_email: z.boolean().optional(),
  expo_push_token: z.string().max(200).optional(),
  fcm_token: z.string().max(500).optional(),
});

// GET /api/user/me - Get current user profile
router.get('/me', requireAuth, async (req, res: Response) => {
  const { userId } = req as AuthenticatedRequest;

  const { data, error } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) {
    res.status(404).json({ data: null, error: { code: 'NOT_FOUND', message: 'User profile not found' } });
    return;
  }

  res.json({ data, error: null });
});

// PATCH /api/user/me - Update preferences
router.patch('/me', requireAuth, validate(updatePreferencesSchema), async (req, res: Response) => {
  const { userId } = req as AuthenticatedRequest;

  const { data, error } = await supabaseAdmin
    .from('users')
    .update(req.body)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    res.status(500).json({ data: null, error: { code: 'DB_ERROR', message: error.message } });
    return;
  }

  res.json({ data, error: null });
});

// POST /api/user/register - Create user profile after Supabase auth signup
router.post('/register', requireAuth, async (req, res: Response) => {
  const { userId, userEmail } = req as AuthenticatedRequest;

  // Check if profile already exists
  const { data: existing } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('id', userId)
    .single();

  if (existing) {
    res.status(200).json({ data: existing, error: null });
    return;
  }

  const timezone = (req.body.timezone as string) || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const { data, error } = await supabaseAdmin
    .from('users')
    .insert({
      id: userId,
      email: userEmail,
      timezone,
      display_name: req.body.display_name || null,
    })
    .select()
    .single();

  if (error) {
    res.status(500).json({ data: null, error: { code: 'DB_ERROR', message: error.message } });
    return;
  }

  res.status(201).json({ data, error: null });
});

export default router;
