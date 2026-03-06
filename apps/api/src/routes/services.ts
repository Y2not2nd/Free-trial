import { Router, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';

const router = Router();

// GET /api/services - List known services (for autocomplete)
router.get('/', requireAuth, async (req, res: Response) => {
  const { search } = req.query;

  let query = supabaseAdmin
    .from('known_services')
    .select('id, name, domain, default_trial_days, cancellation_url, category, icon_url')
    .order('name');

  if (search) {
    query = query.or(`name.ilike.%${search}%,domain.ilike.%${search}%`);
  }

  const { data, error } = await query.limit(20);

  if (error) {
    res.status(500).json({ data: null, error: { code: 'DB_ERROR', message: error.message } });
    return;
  }

  res.json({ data, error: null });
});

// GET /api/services/lookup?domain=example.com - Lookup by domain
router.get('/lookup', requireAuth, async (req, res: Response) => {
  const domain = req.query.domain as string;
  if (!domain) {
    res.status(400).json({ data: null, error: { code: 'VALIDATION_ERROR', message: 'domain query parameter required' } });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('known_services')
    .select('*')
    .or(`domain.eq.${domain},alternate_domains.cs.{${domain}}`)
    .single();

  if (error || !data) {
    res.status(404).json({ data: null, error: { code: 'NOT_FOUND', message: 'Service not found' } });
    return;
  }

  res.json({ data, error: null });
});

export default router;
