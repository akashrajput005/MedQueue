import { Queue } from 'bullmq';
import { env } from '../config/env';
import { redis } from '../config/redis';

export const BOOKING_EXPIRY_QUEUE = 'booking-expiry';

export interface BookingExpiryJobData {
  bookingId: string;
}

export const bookingExpiryQueue = new Queue<BookingExpiryJobData>(BOOKING_EXPIRY_QUEUE, {
  connection: redis.options as any,
});
