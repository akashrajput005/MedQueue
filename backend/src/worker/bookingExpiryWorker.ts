import { Worker, Job } from 'bullmq';
import { BOOKING_EXPIRY_QUEUE, BookingExpiryJobData } from '../queues/bookingQueue';
import { redis } from '../config/redis';
import { dbPool, withTransaction } from '../config/db';

export const bookingExpiryWorker = new Worker<BookingExpiryJobData>(
  BOOKING_EXPIRY_QUEUE,
  async (job: Job<BookingExpiryJobData>) => {
    const { bookingId } = job.data;

    await withTransaction(async (client) => {
      const result = await client.query(
        `SELECT * FROM bookings
         WHERE id = $1
         FOR UPDATE`,
        [bookingId]
      );

      const booking = result.rows[0];
      if (!booking) return;

      if (booking.status === 'PENDING' && booking.hold_expires_at && booking.hold_expires_at <= new Date()) {
        const seats = booking.seats as string[];

        await client.query(
          `UPDATE bookings
           SET status = 'FAILED', updated_at = NOW()
           WHERE id = $1`,
          [bookingId]
        );

        await client.query(
          `UPDATE seats
           SET status = 'available'
           WHERE show_id = $1 AND seat_number = ANY($2)`,
          [booking.show_id, seats]
        );

        await client.query(
          `INSERT INTO booking_events (booking_id, event_type, details)
           VALUES ($1, $2, $3)`,
          [bookingId, 'EXPIRED', { reason: 'hold expired' }]
        );
      }
    });
  },
  {
    connection: redis.options as any,
  }
);
