import admin from 'firebase-admin';

import { env } from './env';
import { logger } from '../utils/logger';

// Initialize Firebase Admin SDK with service account from env
let initialized = false;

export const getFirestore = (): admin.firestore.Firestore => {
  if (!initialized) {
    if (admin.apps.length === 0) {
      try {
        const privateKey = env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
        if (env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && privateKey) {
          admin.initializeApp({
            credential: admin.credential.cert({
              projectId: env.FIREBASE_PROJECT_ID,
              clientEmail: env.FIREBASE_CLIENT_EMAIL,
              privateKey,
            }),
          });
        } else {
          // Fallback to Application Default Credentials
          admin.initializeApp();
        }
      } catch (err) {
        logger.error({ err }, 'Failed to initialize Firebase Admin');
        throw err;
      }
    }
    initialized = true;
  }
  return admin.firestore();
};
