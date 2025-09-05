import { DateTime } from 'luxon';

import { EventConflictError } from '../errors';
import { CreateEventDto, Event, EventResponse } from '../schemas/events';
import { EventsRepository } from '../repositories/eventsRepository';
import { env } from '../settings/env';
import { createSlotBookingConditionService } from './slotBookingConditionService';

export interface EventsService {
  getFreeSlots(date: string, timezone: string): Promise<string[]>;
  createEvent(dto: CreateEventDto): Promise<Event>;
  getEvents(startDate: string, endDate: string): Promise<EventResponse[]>;
}

/**
 * Checks if a proposed time slot overlaps with an existing event
 * Two time intervals overlap if one starts before the other ends
 */
function slotsOverlap(
  slotStart: DateTime,
  slotEnd: DateTime,
  event: { startUtcIso: string; endUtcIso: string },
): boolean {
  const eventStart = DateTime.fromISO(event.startUtcIso, { zone: 'utc' });
  const eventEnd = DateTime.fromISO(event.endUtcIso, { zone: 'utc' });

  // Two intervals overlap if: slotStart < eventEnd AND slotEnd > eventStart
  // This covers all possible overlap scenarios:
  // 1. Slot starts during event
  // 2. Slot ends during event
  // 3. Slot completely contains event
  // 4. Event completely contains slot
  return slotStart < eventEnd && slotEnd > eventStart;
}

/*
  12:00 - 12:30
  12:00 - 12:40

*/
export function createEventsService(repo: EventsRepository): EventsService {
  const slotBookingConditionService = createSlotBookingConditionService(repo);

  return {
    async getFreeSlots(date: string, timezone: string): Promise<string[]> {
      const workingDayStart = DateTime.fromISO(date, { zone: env.TIMEZONE_DEFAULT }).set({
        hour: env.START_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
      const workingDayEnd = DateTime.fromISO(date, { zone: env.TIMEZONE_DEFAULT }).set({
        hour: env.END_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });

      const isSlotBookable = await slotBookingConditionService.canBookSlot(date);
      if (!isSlotBookable.ok) {
        return [];
      }

      // Query events that overlap with our working day window
      const existingEvents = await repo.findOverlapping(
        workingDayStart.toISO()!,
        workingDayEnd.toISO()!,
      );

      // Generate all potential time slots for the day
      const freeSlots: string[] = [];
      let currentSlotStart = workingDayStart;

      while (currentSlotStart <= workingDayEnd) {
        const currentSlotEnd = currentSlotStart.plus({ minutes: env.SLOT_DURATION_MINUTES });

        // Check if this slot conflicts with any existing event
        const hasConflict = existingEvents.filter((event) =>
          slotsOverlap(currentSlotStart, currentSlotEnd, event),
        );

        if (hasConflict.length < env.MAX_PATIENT_PER_SLOT) {
          // Convert to requested timezone and add to results
          const formattedSlot = currentSlotStart
            .setZone(timezone)
            .toFormat("yyyy-MM-dd'T'HH:mm:ss");
          freeSlots.push(formattedSlot);
        }

        // Move to next potential slot
        currentSlotStart = currentSlotStart.plus({ minutes: env.SLOT_DURATION_MINUTES });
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

      const isSlotBookable = await slotBookingConditionService.canBookSlot(startUtcIso);
      if (!isSlotBookable.ok) {
        throw new EventConflictError(isSlotBookable.message);
      }

      // Check if event overlaps with an existing appointment
      const overlappingEvents = await repo.findOverlapping(startUtcIso, endUtcIso);
      if (overlappingEvents.length >= env.MAX_PATIENT_PER_SLOT) {
        throw new EventConflictError('Reached max patient capacity for this slot');
      }

      const created = await repo.create({
        startUtcIso,
        endUtcIso,
        durationMinutes: dto.duration,
      });

      return created;
    },

    async getEvents(startDate: string, endDate: string): Promise<EventResponse[]> {
      const startUtc = DateTime.fromISO(startDate, { zone: env.TIMEZONE_DEFAULT })
        .startOf('day')
        .toUTC()
        .toISO();
      const endUtc = DateTime.fromISO(endDate, { zone: env.TIMEZONE_DEFAULT })
        .endOf('day')
        .toUTC()
        .toISO();

      const events = await repo.findOverlapping(startUtc!, endUtc!);

      // Convert UTC dates to environment timezone for each event
      const eventsWithLocalTimezone: EventResponse[] = events.map((event) => {
        // Convert UTC ISO strings to environment timezone
        const startInLocalTz = DateTime.fromISO(event.startUtcIso, { zone: 'utc' })
          .setZone(env.TIMEZONE_DEFAULT)
          .toISO();
        const endInLocalTz = DateTime.fromISO(event.endUtcIso, { zone: 'utc' })
          .setZone(env.TIMEZONE_DEFAULT)
          .toISO();

        return {
          id: event.id,
          durationMinutes: event.durationMinutes,
          createdAt: event.createdAt,
          // Return local timezone fields instead of UTC
          startLocalIso: startInLocalTz!,
          endLocalIso: endInLocalTz!,
        };
      });

      return eventsWithLocalTimezone;
    },
  };
}
