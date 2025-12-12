# MedQueue

Real-time, high-concurrency healthcare booking & triage system with concurrency-safe seat reservations.

## Features

- **Concurrent Booking**: Prevents overbooking with PostgreSQL row-level locking
- **Booking Management**: Reserve, confirm, and cancel appointments
- **Real-time Updates**: Live seat availability (when WebSocket is enabled)
- **Simple UI**: Clean, responsive interface for patients and staff

## Docker Deployment

### Prerequisites

- Docker
- Docker Compose

### Running with Docker

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd MedQueue
   ```

2. Start all services:
   ```bash
   docker-compose up -d --build
   ```

3. The application will be available at:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:4000
   - PostgreSQL: localhost:5432
   - Redis: localhost:6379

4. To view logs:
   ```bash
   docker-compose logs -f
   ```

5. To stop the services:
   ```bash
   docker-compose down
   ```

### Environment Variables

Create a `.env` file in the project root with the following variables:

```env
# Backend
NODE_ENV=production
PORT=4000
DATABASE_URL=postgres://postgres:postgres@db:5432/medqueue
REDIS_URL=redis://redis:6379

# Frontend
VITE_API_BASE_URL=http://localhost:4000

# PostgreSQL
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=medqueue
```

## Prerequisites

- Docker & Docker Compose
- Node.js 18+
- npm or yarn

## Quick Start

1. **Start the database and services:**
   ```bash
   cd backend
   docker-compose up -d postgres redis
   ```

2. **Set up the database:**
   ```bash
   # Install dependencies
   npm install
   
   # Run migrations
   npx ts-node src/migrations/001_initial_schema.ts
   ```

3. **Start the backend server:**
   ```bash
   # In backend directory
   npm install
   npm run dev
   ```
   The API will be available at `http://localhost:3000`

4. **Start the frontend:**
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```
   The frontend will open in your default browser (typically at `http://localhost:5173`)

## API Endpoints

### Shows
- `GET /api/shows` - List all available shows
- `GET /api/shows/:id` - Get show details

### Seats
- `GET /api/shows/:showId/seats` - List all seats for a show with availability

### Bookings
- `POST /api/bookings` - Create a new booking
  ```json
  {
    "showId": 1,
    "seatIds": [1, 2, 3],
    "userName": "John Doe",
    "userEmail": "john@example.com"
  }
  ```
- `GET /api/bookings/:id` - Get booking details
- `POST /api/bookings/:id/confirm` - Confirm a booking
- `POST /api/bookings/:id/cancel` - Cancel a booking

## Environment Variables

### Backend (`.env` in `backend/`)
```
# Server
PORT=3000
NODE_ENV=development

# Database
PGUSER=postgres
PGHOST=localhost
PGPASSWORD=postgres
PGDATABASE=medqueue
PGPORT=5432

# Redis (for BullMQ worker)
REDIS_URL=redis://localhost:6379

# Session (optional)
SESSION_SECRET=your-session-secret
```

## Project Structure

```
.
├── backend/               # Backend API
│   ├── src/
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── worker/       # Background jobs
│   │   └── index.ts      # App entry point
│   ├── docker-compose.yml # Local services
│   └── package.json
│
└── frontend/             # React frontend
    ├── public/
    ├── src/
    │   ├── pages/       # Page components
    │   ├── hooks/       # Custom hooks
    │   └── App.tsx      # Main component
    └── package.json
```

## Troubleshooting

### Port Issues
If you encounter port conflicts, update the following files:
- Backend: Modify `PORT` in `backend/.env`
- Frontend: Update `vite.config.ts` and restart the dev server

### Database Connection
Ensure Postgres and Redis are running via Docker:
```bash
docker ps  # Check if containers are running
```

## License
MIT
