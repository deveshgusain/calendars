import { DateTime } from 'luxon';
import { EventConflictError } from '../errors';
import { CreateEventDto, Event } from '../schemas/events';
import { EventsRepository } from '../repositories/eventsRepository';
import { env } from '../settings/env';

export interface EventsService {
  getFreeSlots(date: string, timezone: string): Promise<string[]>;
  createEvent(dto: CreateEventDto): Promise<Event>;
  getEvents(startDate: string, endDate: string): Promise<Event[]>;
}

export function createEventsService(repo: EventsRepository): EventsService {
  return {
    async getFreeSlots(date: string, timezone: string): Promise<string[]> {
      const startDateTime = DateTime.fromISO(date, { zone: env.TIMEZONE_DEFAULT }).set({
        hour: env.START_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
      const endDateTime = DateTime.fromISO(date, { zone: env.TIMEZONE_DEFAULT }).set({
        hour: env.END_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });

      // Query events that overlap this window
      const overlappingEvents = await repo.findOverlapping(
        startDateTime.toISO()!,
        endDateTime.toISO()!,
      );

      // Filter free slots and format to requested zone
      const freeSlots = [];
      for (
        let t = startDateTime;
        t <= endDateTime;
        t = t.plus({ minutes: env.SLOT_DURATION_MINUTES })
      ) {
        if (
          overlappingEvents.some((e) => {
            const eStart = DateTime.fromISO(e.startUtcIso, { zone: 'utc' });
            const eEnd = DateTime.fromISO(e.endUtcIso, { zone: 'utc' });
            // Overlap if t is between eStart and eEnd OR t+slot is betweeb eStart and eEnd
            return (
              (t >= eStart && t < eEnd) ||
              (t.plus({ minutes: env.SLOT_DURATION_MINUTES }) > eStart &&
                t.plus({ minutes: env.SLOT_DURATION_MINUTES }) < eEnd)
            );
          })
        ) {
          continue; // Skip if overlaps with an event
        }
        const freeSlot = t.setZone(timezone).toFormat("yyyy-MM-dd'T'HH:mm:ss");
        freeSlots.push(freeSlot);
      }
      return freeSlots;
    },

    async createEvent(dto: CreateEventDto): Promise<Event> {
      // Start time
      const startLocalTimezone = DateTime.fromISO(dto.dateTime, { zone: env.TIMEZONE_DEFAULT });
      const startUtcIso = startLocalTimezone.toUTC().toISO()!;

      // End Time
      const endLocalTimezone = startLocalTimezone.plus({ minutes: dto.duration });
      const endUtcIso = endLocalTimezone.toUTC().toISO()!;

      // Limit
      const startLimit = DateTime.fromISO(startUtcIso, { zone: env.TIMEZONE_DEFAULT }).set({
        hour: env.START_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
      const endLimit = DateTime.fromISO(startUtcIso, { zone: env.TIMEZONE_DEFAULT }).set({
        hour: env.END_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });

      if (startLocalTimezone < startLimit || startLocalTimezone >= endLimit) {
        throw new EventConflictError('Start time is outside working hours');
      }

      // Check if end time is outside working hours
      if (endLocalTimezone < startLimit || endLocalTimezone >= endLimit) {
        throw new EventConflictError('End time is outside working hours');
      }

      // Check if event overlaps with an existing appointment
      const overlappingEvents = await repo.findOverlapping(startUtcIso, endUtcIso);
      if (overlappingEvents.length > 0) {
        throw new EventConflictError('Overlaps with an existing appointment');
      }

      const created = await repo.create({
        startUtcIso,
        endUtcIso,
        durationMinutes: dto.duration,
      });

      return created;
    },

    async getEvents(startDate: string, endDate: string): Promise<Event[]> {
      const startUtc = DateTime.fromISO(startDate, { zone: env.TIMEZONE_DEFAULT })
        .startOf('day')
        .toUTC()
        .toISO();
      const endUtc = DateTime.fromISO(endDate, { zone: env.TIMEZONE_DEFAULT })
        .endOf('day')
        .toUTC()
        .toISO();
      return repo.findOverlapping(startUtc!, endUtc!);
    },
  };
}
