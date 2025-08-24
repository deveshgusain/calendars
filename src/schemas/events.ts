import { z } from 'zod';

import { isValidIanaZone } from '../utils/timezone';

export const CreateEventSchema = z.object({
  dateTime: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/),
  duration: z.number().int().min(1),
});

export const GetEventsQuerySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const FreeSlotsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timezone: z
    .string()
    .min(1)
    .refine((v) => isValidIanaZone(v), { message: 'Invalid IANA timezone' }),
});

export type CreateEventDto = z.infer<typeof CreateEventSchema>;
export type GetEventsQueryDto = z.infer<typeof GetEventsQuerySchema>;
export type FreeSlotsQueryDto = z.infer<typeof FreeSlotsQuerySchema>;

export type Event = {
  id: string;
  startUtcIso: string; // stored in UTC ISO
  endUtcIso: string; // stored in UTC ISO, derived from start + duration at creation time
  durationMinutes: number;
  createdAt: string;
};

// API response type with local timezone fields
export type EventResponse = {
  id: string;
  startLocalIso: string; // converted to environment timezone from UTC
  endLocalIso: string; // converted to environment timezone from UTC
  durationMinutes: number;
  createdAt: string;
};
