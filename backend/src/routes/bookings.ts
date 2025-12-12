import { Router, Request, Response } from 'express';
import {
  getBookingById,
  confirmBooking,
  cancelBooking,
} from '../services/bookingService';

const router = Router();

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const booking = await getBookingById(req.params.id);
    if (!booking) {
      res.status(404).json({ message: 'booking not found' });
      return;
    }
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: 'failed to fetch booking' });
  }
});

router.post('/:id/confirm', async (req: Request, res: Response) => {
  try {
    const booking = await confirmBooking(req.params.id);
    res.json(booking);
  } catch (err: any) {
    if (err.message === 'BOOKING_NOT_FOUND') {
      res.status(404).json({ message: 'booking not found' });
      return;
    }
    res.status(500).json({ message: 'failed to confirm booking' });
  }
});

router.post('/:id/cancel', async (req: Request, res: Response) => {
  try {
    const booking = await cancelBooking(req.params.id);
    res.json(booking);
  } catch (err: any) {
    if (err.message === 'BOOKING_NOT_FOUND') {
      res.status(404).json({ message: 'booking not found' });
      return;
    }
    res.status(500).json({ message: 'failed to cancel booking' });
  }
});

export default router;
