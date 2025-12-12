import { withTransaction } from '../config/db';
import { bookingExpiryQueue } from '../queues/bookingQueue';
import { dbPool } from '../config/db';

export interface CreateBookingInput {
  showId: string;
  userId: string;
  seats: string[]; // seat_numbers
}

export async function createBookingWithHold(input: CreateBookingInput) {
  const { showId, userId, seats } = input;
  if (!seats.length) {
    throw new Error('NO_SEATS');
  }

  const booking = await withTransaction(async (client) => {
    const seatsResult = await client.query(
      `SELECT * FROM seats
       WHERE show_id = $1
       AND seat_number = ANY($2)
       FOR UPDATE`,
      [showId, seats]
    );

    if (seatsResult.rows.length !== seats.length) {
      throw new Error('SEATS_NOT_FOUND');
    }

    const unavailable = seatsResult.rows.find(
      (row: any) => row.status !== 'available'
    );
    if (unavailable) {
      throw new Error('SEAT_UNAVAILABLE');
    }

    const holdMinutes = 2;
    const bookingResult = await client.query(
      `INSERT INTO bookings (show_id, user_id, seats, status, hold_expires_at)
       VALUES ($1, $2, $3, 'PENDING', NOW() + INTERVAL '${holdMinutes} minutes')
       RETURNING *`,
      [showId, userId, JSON.stringify(seats)]
    );

    const seatIds = seatsResult.rows.map((r: any) => r.id);
    await client.query(
      `UPDATE seats SET status = 'blocked'
       WHERE id = ANY($1::uuid[])`,
      [seatIds]
    );

    const booking = bookingResult.rows[0];
    await client.query(
      `INSERT INTO booking_events (booking_id, event_type, details)
       VALUES ($1, $2, $3)`,
      [booking.id, 'CREATED_PENDING', { seats }]
    );

    return booking;
  });

  await bookingExpiryQueue.add(
    'expire-booking',
    { bookingId: booking.id as string },
    { delay: 2 * 60 * 1000 }
  );

  return booking;
}

export async function getBookingById(id: string) {
  const result = await dbPool.query('SELECT * FROM bookings WHERE id = $1', [id]);
  return result.rows[0] || null;
}

export async function confirmBooking(id: string) {
  return withTransaction(async (client) => {
    const result = await client.query(
      `SELECT * FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );
    const booking = result.rows[0];
    if (!booking) {
      throw new Error('BOOKING_NOT_FOUND');
    }

    if (booking.status === 'CONFIRMED') {
      return booking;
    }

    const updated = await client.query(
      `UPDATE bookings
       SET status = 'CONFIRMED', updated_at = NOW(), version = version + 1
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    const confirmed = updated.rows[0];
    await client.query(
      `INSERT INTO booking_events (booking_id, event_type, details)
       VALUES ($1, $2, $3)`,
      [id, 'CONFIRMED', {}]
    );

    return confirmed;
  });
}

export async function cancelBooking(id: string) {
  return withTransaction(async (client) => {
    const result = await client.query(
      `SELECT * FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );
    const booking = result.rows[0];
    if (!booking) {
      throw new Error('BOOKING_NOT_FOUND');
    }

    const updated = await client.query(
      `UPDATE bookings
       SET status = 'CANCELLED', updated_at = NOW(), version = version + 1
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    const seats = booking.seats as string[];
    await client.query(
      `UPDATE seats
       SET status = 'available'
       WHERE show_id = $1 AND seat_number = ANY($2)`,
      [booking.show_id, seats]
    );

    await client.query(
      `INSERT INTO booking_events (booking_id, event_type, details)
       VALUES ($1, $2, $3)`,
      [id, 'CANCELLED', {}]
    );

    return updated.rows[0];
  });
}
