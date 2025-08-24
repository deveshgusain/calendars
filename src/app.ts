import express, { Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import expressRateLimit from 'express-rate-limit';

import { env } from './settings/env';
import { router } from './routes';
import { errorMiddleware } from './middlewares/errorMiddleware';
import { logger } from './utils/logger';

export const app = express();

// Security middlewares
app.use(helmet());
app.use((req, res, next) => {
  const allowed = (env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const isDev = env.NODE_ENV !== 'production';
  const origin = req.headers.origin as string | undefined;
  const allow = isDev || !origin || allowed.includes(origin);
  return cors({
    origin: allow ? (origin ?? true) : false,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
    credentials: false,
  })(req, res, next);
});

// Rate limiting
app.use(
  expressRateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
  }),
);

// Body parser with limit and JSON content-type enforcement for JSON endpoints
app.use((req, res, next) => {
  if (req.method === 'POST' || req.method === 'PATCH' || req.method === 'PUT') {
    const contentType = req.headers['content-type'] || '';
    if (!contentType.startsWith('application/json')) {
      res.status(415).json({
        error: { code: 'VALIDATION_ERROR', message: 'Content-Type must be application/json' },
      });
      return;
    }
  }
  next();
});
app.use(express.json({ limit: '1mb' }));

// Minimal request logger
app.use((req, _res, next) => {
  logger.info({ method: req.method, url: req.url }, 'Incoming request');
  next();
});

// API routes
app.use(
  '/api/v1',
  (req, res, next) => {
    if (req.method === 'GET') {
      res.set('Cache-Control', 'no-store');
    }
    next();
  },
  router,
);

// Health
app.get('/health', (_req: Request, res: Response) => {
  res.set('Cache-Control', 'no-store');
  res.status(200).json({ data: { status: 'ok', env: env.NODE_ENV } });
});

// Error handler
app.use(errorMiddleware);
