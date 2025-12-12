import { Router, Request, Response } from 'express';
import { Show } from '../models/show';
import { Booking } from '../models/booking';
import { User } from '../models/user';

const router = Router();

// Create a new show
router.post('/shows', async (req: Request, res: Response) => {
  try {
    const { name, date, time, totalSeats, doctorId } = req.body;
    
    const show = Show.build({
      name,
      date: new Date(date),
      time,
      totalSeats,
      doctor: doctorId,
      availableSeats: totalSeats,
      bookedSeats: []
    });

    await show.save();
    res.status(201).send(show);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error creating show' });
  }
});

// Get all shows with booking details
router.get('/shows', async (req: Request, res: Response) => {
  try {
    const shows = await Show.find({})
      .populate('doctor', 'name email')
      .sort({ date: 1, time: 1 });
    
    res.send(shows);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error fetching shows' });
  }
});

// Get all bookings with user and show details
router.get('/bookings', async (req: Request, res: Response) => {
  try {
    const { showId, status, from, to } = req.query;
    
    const filter: any = {};
    if (showId) filter.show = showId;
    if (status) filter.status = status;
    
    if (from || to) {
      filter.bookingTime = {};
      if (from) filter.bookingTime.$gte = new Date(from as string);
      if (to) filter.bookingTime.$lte = new Date(to as string);
    }
    
    const bookings = await Booking.find(filter)
      .populate('user', 'name email')
      .populate('show', 'name date time')
      .sort({ bookingTime: -1 });
    
    res.send(bookings);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error fetching bookings' });
  }
});

// Get all users
router.get('/users', async (req: Request, res: Response) => {
  try {
    const users = await User.find({ role: 'patient' })
      .select('-password')
      .sort({ name: 1 });
    
    res.send(users);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error fetching users' });
  }
});

// Update show details
router.patch('/shows/:id', async (req: Request, res: Response) => {
  try {
    const updates = req.body;
    delete updates.bookedSeats; // Prevent direct modification of booked seats
    
    const show = await Show.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    
    if (!show) {
      return res.status(404).send({ message: 'Show not found' });
    }
    
    res.send(show);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error updating show' });
  }
});

// Cancel a show and all its bookings
router.delete('/shows/:id', async (req: Request, res: Response) => {
  try {
    const session = await Show.startSession();
    session.startTransaction();
    
    try {
      // Delete the show
      const show = await Show.findByIdAndDelete(req.params.id).session(session);
      
      if (!show) {
        await session.abortTransaction();
        return res.status(404).send({ message: 'Show not found' });
      }
      
      // Cancel all bookings for this show
      await Booking.updateMany(
        { show: req.params.id, status: { $ne: 'cancelled' } },
        { $set: { status: 'cancelled', cancelledAt: new Date() } },
        { session }
      );
      
      await session.commitTransaction();
      res.send({ message: 'Show and all associated bookings cancelled' });
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error cancelling show' });
  }
});

export default router;
