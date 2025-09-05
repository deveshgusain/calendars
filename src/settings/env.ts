import 'dotenv/config';
import { z } from 'zod';
import { IANAZone } from 'luxon';

import { logger } from '../utils/logger';

// Validate and expose environment variables and app availability config
const EnvSchemaBase = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  START_HOUR: z.coerce.number().int().min(0).max(23).default(10),
  END_HOUR: z.coerce.number().int().min(1).max(24).default(17),
  SLOT_DURATION_MINUTES: z.coerce.number().int().min(1).default(30),
  TIMEZONE_DEFAULT: z
    .string()
    .refine((v) => IANAZone.isValidZone(v), {
      message: 'TIMEZONE_DEFAULT must be a valid IANA zone',
    })
    .default('America/Los_Angeles'),

  // Comma-separated list of allowed origins for CORS. Use '*' only in development.
  CORS_ALLOWED_ORIGINS: z.string().optional(),

  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  MAX_PATIENT_PER_SLOT: z.coerce.number().int().min(1).default(1),
});

const EnvSchema = EnvSchemaBase.superRefine((env, ctx) => {
  // END_HOUR must be strictly greater than START_HOUR (to define a positive window)
  if (env.END_HOUR <= env.START_HOUR) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'END_HOUR must be greater than START_HOUR',
      path: ['END_HOUR'],
    });
  }

  // If END_HOUR is 24, START_HOUR must be <= 23 (already enforced) and window can be full 24h

  // Validate that SLOT_DURATION_MINUTES does not exceed the available window (END_HOUR - START_HOUR) * 60
  const availableMinutes = (env.END_HOUR - env.START_HOUR) * 60;
  if (env.SLOT_DURATION_MINUTES > availableMinutes) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `SLOT_DURATION_MINUTES cannot be greater than the available time window (END_HOUR - START_HOUR) * 60 (${availableMinutes})`,
      path: ['SLOT_DURATION_MINUTES'],
    });
  }
});

export type Env = z.infer<typeof EnvSchema>;

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  // Log full validation issues and exit the process immediately
  logger.error({ issues: parsed.error.issues }, 'Environment validation failed');
  process.exit(1);
}

export const env: Env = parsed.data;
