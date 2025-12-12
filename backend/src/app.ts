import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { json } from 'body-parser';
import { showRouter } from './routes/show';
import { bookingRouter } from './routes/booking';
import { adminRouter } from './routes/admin';
import { NotFoundError } from './errors/not-found-error';

const app = express();
app.use(cors());
app.use(json());

// Routes
app.use('/api/shows', showRouter);
app.use('/api/bookings', bookingRouter);
app.use('/api/admin', adminRouter);

// Not found handler
app.all('*', (req: Request, res: Response, next: NextFunction) => {
  next(new NotFoundError());
});

// Error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof NotFoundError) {
    return res.status(404).send({ message: 'Not found' });
  }
  
  console.error(err);
  res.status(500).send({ message: 'Something went wrong' });
});

export { app };
