import { IANAZone } from 'luxon';

/** Returns true if the provided string is a valid IANA timezone identifier. */
export function isValidIanaZone(zone: string): boolean {
  return IANAZone.isValidZone(zone);
}
