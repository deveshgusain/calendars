import { DateTime } from 'luxon';

import type { EventsRepository } from '../repositories/eventsRepository';
import type { SlotBookingCondition, ConditionResponse } from './slotBookingCondition';

export function createMonthSlotBookingCondition(
  limit: number,
  repo: EventsRepository,
): SlotBookingCondition {
  return {
    async isSlotBookable(currDate: string): Promise<ConditionResponse> {
      const firstDayOfMonth = DateTime.fromISO(currDate, { zone: 'utc' }).startOf('month');
      const lastDayOfMonth = DateTime.fromISO(currDate, { zone: 'utc' }).endOf('month');
      const count = await repo.findEventsCount(firstDayOfMonth.toISO()!, lastDayOfMonth.toISO()!);
      if (count < limit) {
        return { ok: true };
      } else {
        return {
          ok: false,
          message: `Monthly limit reached of events ${limit}`,
        };
      }
    },
  };
}
