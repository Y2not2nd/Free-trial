import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { validateEnv } from './config/env';
import trialRoutes from './routes/trials';
import serviceRoutes from './routes/services';
import userRoutes from './routes/user';
import { startCronJobs } from './workers/cron';

const env = validateEnv();

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS.split(','), credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Request source tracking
app.use((req, _res, next) => {
  const source = req.headers['x-source'];
  if (source) {
    (req as any).clientSource = source;
  }
  next();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/trials', trialRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/user', userRoutes);

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    data: null,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  });
});

const port = parseInt(env.PORT, 10);

app.listen(port, () => {
  console.log(`FreeTR API running on port ${port}`);
  startCronJobs();
});

export default app;
