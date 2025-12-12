import { Router, Request, Response } from 'express';
import { Show } from '../models/show';
import { Booking } from '../models/booking';

const router = Router();

// Create a new booking
router.post('/', async (req: Request, res: Response) => {
  try {
    const { showId, userId, seatNumber, patientName, patientAge } = req.body;
    
    // Check if the show exists
    const show = await Show.findById(showId);
    if (!show) {
      return res.status(404).send({ message: 'Show not found' });
    }

    // Check if the seat is already booked
    const existingBooking = await Booking.findOne({
      show: showId,
      seatNumber,
      status: { $ne: 'cancelled' }
    });

    if (existingBooking) {
      return res.status(400).send({ message: 'Seat already booked' });
    }

    // Create the booking
    const booking = Booking.build({
      show: showId,
      user: userId,
      seatNumber,
      patientName,
      patientAge,
      status: 'confirmed',
      bookingTime: new Date()
    });

    await booking.save();
    
    // Update the show's booked seats
    await Show.findByIdAndUpdate(showId, {
      $push: { bookedSeats: seatNumber }
    });

    res.status(201).send(booking);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error creating booking' });
  }
});

// Get user's bookings
router.get('/user/:userId', async (req: Request, res: Response) => {
  try {
    const bookings = await Booking.find({ user: req.params.userId })
      .populate('show', 'name date time')
      .sort({ bookingTime: -1 });
    
    res.send(bookings);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error fetching bookings' });
  }
});

// Cancel a booking
router.patch('/:id/cancel', async (req: Request, res: Response) => {
  try {
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).send({ message: 'Booking not found' });
    }
    
    if (booking.status === 'cancelled') {
      return res.status(400).send({ message: 'Booking already cancelled' });
    }
    
    booking.status = 'cancelled';
    await booking.save();
    
    // Remove the seat from show's booked seats
    await Show.findByIdAndUpdate(booking.show, {
      $pull: { bookedSeats: booking.seatNumber }
    });
    
    res.send({ message: 'Booking cancelled successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error cancelling booking' });
  }
});

export { router as bookingRouter };
