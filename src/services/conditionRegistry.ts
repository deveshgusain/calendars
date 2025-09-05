import type { SlotBookingCondition, ConditionResponse } from './slotBookingCondition';

export interface ConditionRegistry {
  addCondition(slotCondtition: SlotBookingCondition): void;
  applyRule(currDate: string): Promise<ConditionResponse>;
}

export function createConditionRegistry(): ConditionRegistry {
  const rules: SlotBookingCondition[] = [];
  return {
    async addCondition(slotCondtition: SlotBookingCondition) {
      rules.push(slotCondtition);
    },
    async applyRule(currDate: string) {
      // const results = await Promise.all(rules.map(rule => (
      //     rule.isSlotBookable(currDate)
      // )))
      // return results.every(result => (
      //     result == true
      // ))
      for (const rule of rules) {
        const ruleResponse = await rule.isSlotBookable(currDate);
        if (!ruleResponse.ok) {
          return ruleResponse;
        }
      }
      return { ok: true };
    },
  };
}
