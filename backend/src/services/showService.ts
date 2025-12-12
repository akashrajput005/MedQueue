import { dbPool, withTransaction } from '../config/db';
import { QueryResult } from 'pg';

export interface CreateShowInput {
  title: string;
  type: 'clinic' | 'teleconsult' | 'bus' | 'show';
  start_time: string;
  total_seats?: number;
  concurrent_capacity?: number;
}

export async function createShow(input: CreateShowInput): Promise<QueryResult> {
  const { title, type, start_time, total_seats, concurrent_capacity } = input;

  return withTransaction(async (client) => {
    const showResult: QueryResult = await client.query(
      `INSERT INTO shows (title, type, start_time, total_seats, concurrent_capacity)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [title, type, start_time, total_seats || null, concurrent_capacity || null]
    );

    const show = showResult.rows[0];

    if (total_seats && total_seats > 0) {
      const values: string[] = [];
      const params: any[] = [show.id];
      for (let i = 1; i <= total_seats; i += 1) {
        params.push(String(i));
        values.push(`($1, $${params.length})`);
      }
      await client.query(
        `INSERT INTO seats (show_id, seat_number) VALUES ${values.join(',')}`,
        params,
      );
    }

    return showResult;
  });
}

export async function listShows(): Promise<QueryResult> {
  return dbPool.query(
    `SELECT s.*, COALESCE(b.booked_count, 0) AS booked_count
     FROM shows s
     LEFT JOIN (
       SELECT show_id, COUNT(*) AS booked_count
       FROM bookings
       WHERE status IN ('PENDING', 'CONFIRMED')
       GROUP BY show_id
     ) b ON b.show_id = s.id
     ORDER BY s.start_time ASC`
  );
}

export async function getShowById(id: string): Promise<QueryResult> {
  return dbPool.query('SELECT * FROM shows WHERE id = $1', [id]);
}
