export type ConditionResponse = { ok: true } | { ok: false; message: string };
export interface SlotBookingCondition {
  isSlotBookable(currDate: string): Promise<ConditionResponse>;
}
