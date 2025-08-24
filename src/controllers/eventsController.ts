import { Request, Response } from 'express';

import { CreateEventSchema, FreeSlotsQuerySchema, GetEventsQuerySchema } from '../schemas/events';
import { createEventsService } from '../services/eventsService';
import { createEventsRepository } from '../repositories/eventsRepository';

const repo = createEventsRepository();
const service = createEventsService(repo);

export async function getFreeSlots(req: Request, res: Response): Promise<void> {
  const query = FreeSlotsQuerySchema.parse(req.query);
  const slots = await service.getFreeSlots(query.date, query.timezone);
  res.status(200).json({ data: slots });
}

export async function postEvent(req: Request, res: Response): Promise<void> {
  const body = CreateEventSchema.parse(req.body);
  const created = await service.createEvent(body);
  res.status(201).location(`/api/v1/events/${created.id}`).json({ data: created });
}

export async function getEvents(req: Request, res: Response): Promise<void> {
  const query = GetEventsQuerySchema.parse(req.query);
  const events = await service.getEvents(query.startDate, query.endDate);
  res.status(200).json({ data: events });
}
