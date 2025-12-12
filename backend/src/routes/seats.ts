import { Router, Request, Response } from 'express';
import { dbPool } from '../config/db';

const router = Router();

router.get('/:showId', async (req: Request, res: Response) => {
  try {
    const result = await dbPool.query(
      `SELECT id, seat_number, status
       FROM seats
       WHERE show_id = $1
       ORDER BY seat_number::int ASC NULLS LAST, seat_number ASC`,
      [req.params.showId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'failed to fetch seats' });
  }
});

export default router;
