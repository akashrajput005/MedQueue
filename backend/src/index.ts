import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { env } from './config/env';
import { dbHealthCheck } from './config/db';
import { redisHealthCheck } from './config/redis';
import showsRouter from './routes/shows';
import adminRouter from './routes/admin';
import bookingsRouter from './routes/bookings';
import seatsRouter from './routes/seats';
import { NotFoundError } from './errors/not-found-error';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', async (_req: Request, res: Response) => {
  try {
    await Promise.all([dbHealthCheck(), redisHealthCheck()]);
    res.json({ 
      status: 'ok', 
      service: 'medqueue-backend',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('Health check failed:', err);
    res.status(500).json({ 
      status: 'error', 
      service: 'medqueue-backend',
      error: 'Service Unavailable',
      timestamp: new Date().toISOString()
    });
  }
});

// API Routes
app.use('/api/shows', showsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/seats', seatsRouter);

// 404 Handler
app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new NotFoundError());
});

// Error Handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Error:', err);
  
  if (err instanceof NotFoundError) {
    return res.status(404).json({
      status: 'error',
      message: 'Not Found',
      timestamp: new Date().toISOString()
    });
  }

  res.status(500).json({
    status: 'error',
    message: 'Internal Server Error',
    timestamp: new Date().toISOString()
  });
});

const PORT = env.port;

// Start server
const server = app.listen(PORT, () => {
  console.log(`\n🚀 MedQueue backend server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health\n`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  console.error('Unhandled Rejection:', err);
  server.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  console.error('Uncaught Exception:', err);
  server.close(() => process.exit(1));
});

export { app };
