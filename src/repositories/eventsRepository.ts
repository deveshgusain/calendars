import { Event } from '../schemas/events';
import { createEventsRepositoryFirestore } from './eventsRepository.firestore';

export interface EventsRepository {
  /**
   * Returns events that overlap the given [startUtc, endUtc) half-open interval.
   * An event overlaps if event.start < endUtc AND event.end > startUtc
   */
  findOverlapping(startUtc: string, endUtc: string): Promise<Event[]>;
  // Accept input without endUtcIso; repository computes and stores it
  create(event: Omit<Event, 'id' | 'createdAt'>): Promise<Event>;

  findEventsCount(startUtc: string, endUtc: string): Promise<number>;
}

export function createEventsRepository(): EventsRepository {
  return createEventsRepositoryFirestore();
}
