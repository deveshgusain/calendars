import { Router } from 'express';

import { getEvents, getFreeSlots, postEvent } from '../controllers/eventsController';
import { asyncHandler } from '../utils/asyncHandler';

export const router = Router();

router.get('/free-slots', asyncHandler(getFreeSlots));
router.post('/events', asyncHandler(postEvent));
router.get('/events', asyncHandler(getEvents));
