import { DateTime } from 'luxon';

import { getFirestore } from '../settings/firebase';
import { Event } from '../schemas/events';
import type { EventsRepository } from './eventsRepository';

// Firestore-backed implementation of EventsRepository
export function createEventsRepositoryFirestore(): EventsRepository {
  const db = getFirestore();
  const collection = db.collection('events');

  return {
    async findOverlapping(startUtc: string, endUtc: string): Promise<Event[]> {
      // Normalize input
      const startIso = DateTime.fromISO(startUtc, { zone: 'utc' }).toISO()!;
      const endIso = DateTime.fromISO(endUtc, { zone: 'utc' }).toISO()!;

      const snap = await collection
        .where('endUtcIso', '>', startIso)
        .where('startUtcIso', '<', endIso)
        .orderBy('endUtcIso', 'asc')
        .get();

      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Event, 'id'>) })) as Event[];
    },

    async create(event: Omit<Event, 'id' | 'createdAt'>): Promise<Event> {
      const now = DateTime.utc().toISO();
      const docRef = await collection.add({ ...event, createdAt: now });
      return {
        id: docRef.id,
        startUtcIso: event.startUtcIso,
        endUtcIso: event.endUtcIso,
        durationMinutes: event.durationMinutes,
        createdAt: now!,
      };
    },

    async findEventsCount(startUtc, endUtc): Promise<number> {
      const startIso = DateTime.fromISO(startUtc, { zone: 'utc' }).toISO()!;
      const endIso = DateTime.fromISO(endUtc, { zone: 'utc' }).toISO()!;

      const snap = await collection
        .where('endUtcIso', '>', startIso)
        .where('startUtcIso', '<', endIso)
        .count()
        .get();

      return snap.data().count;
    },
  };
}
