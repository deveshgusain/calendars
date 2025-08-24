import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

import { AppError } from '../errors';
import { logger } from '../utils/logger';

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // Zod validation error
  if (err instanceof ZodError) {
    res
      .status(400)
      .json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: err.issues } });
    return;
  }

  // Domain errors
  if (err instanceof AppError) {
    const statusByCode: Record<string, number> = {
      VALIDATION_ERROR: 400,
      NOT_FOUND: 404,
      CONFLICT: 409,
      EVENT_CONFLICT: 422,
      INTERNAL_ERROR: 500,
    };
    const status = statusByCode[err.code] ?? 500;
    res
      .status(status)
      .json({ error: { code: err.code, message: err.message, details: err.details } });
    return;
  }

  // Unknown
  logger.error({ err }, 'Unhandled error');
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
}
