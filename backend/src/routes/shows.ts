import { Router, Request, Response } from 'express';
import { listShows, getShowById } from '../services/showService';
import { createBookingWithHold } from '../services/bookingService';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const result = await listShows();
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'failed to list shows' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const result = await getShowById(req.params.id);
    if (!result.rows[0]) {
      res.status(404).json({ message: 'show not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'failed to fetch show' });
  }
});

router.post('/:id/book', async (req: Request, res: Response) => {
  const showId = req.params.id;
  const { userId, seats } = req.body;

  if (!userId || !Array.isArray(seats)) {
    res.status(400).json({ message: 'userId and seats[] are required' });
    return;
  }

  try {
    const booking = await createBookingWithHold({ showId, userId, seats });
    res.status(201).json(booking);
  } catch (err: any) {
    if (err.message === 'NO_SEATS') {
      res.status(400).json({ message: 'no seats selected' });
      return;
    }
    if (err.message === 'SEATS_NOT_FOUND') {
      res.status(404).json({ message: 'one or more seats not found' });
      return;
    }
    if (err.message === 'SEAT_UNAVAILABLE') {
      res.status(409).json({ message: 'one or more seats already reserved' });
      return;
    }
    res.status(500).json({ message: 'failed to create booking' });
  }
});

export default router;
