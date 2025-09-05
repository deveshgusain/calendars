import { EventsRepository } from '../repositories/eventsRepository';
import { ConditionRegistry, createConditionRegistry } from './conditionRegistry';
import { createMonthSlotBookingCondition } from './monthSlotBookingCondiftion';
import type { ConditionResponse } from './slotBookingCondition';

export interface SlotBookingService {
  canBookSlot(currDate: string): Promise<ConditionResponse>;
}

export const createSlotBookingConditionService = (repo: EventsRepository): SlotBookingService => {
  const registry: ConditionRegistry = createConditionRegistry();

  const monthCondition = createMonthSlotBookingCondition(2, repo);
  registry.addCondition(monthCondition);

  return {
    canBookSlot: async (currDate: string) => {
      return registry.applyRule(currDate);
    },
  };
};
