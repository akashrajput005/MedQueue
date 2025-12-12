import { Pool } from 'pg';
import { config } from 'dotenv';

// Load environment variables
config();

// Get database connection details from environment
const dbConfig = {
  user: process.env.DB_USER || 'medqueue',
  host: process.env.DB_HOST || 'db',
  database: process.env.DB_NAME || 'medqueue',
  password: process.env.DB_PASSWORD || 'medqueue',
  port: parseInt(process.env.DB_PORT || '5432', 10),
};

const pool = new Pool(dbConfig);

async function runMigrations() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create shows table
    await client.query(`
      CREATE TABLE IF NOT EXISTS shows (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        date TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create seats table
    await client.query(`
      CREATE TABLE IF NOT EXISTS seats (
        id SERIAL PRIMARY KEY,
        show_id INTEGER REFERENCES shows(id) ON DELETE CASCADE,
        row_number INTEGER NOT NULL,
        seat_number INTEGER NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'available',
        UNIQUE(show_id, row_number, seat_number)
      );
    `);

    // Create bookings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        show_id INTEGER REFERENCES shows(id) ON DELETE CASCADE,
        user_name VARCHAR(255) NOT NULL,
        user_email VARCHAR(255) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        expires_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create booking_seats join table
    await client.query(`
      CREATE TABLE IF NOT EXISTS booking_seats (
        booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
        seat_id INTEGER REFERENCES seats(id) ON DELETE CASCADE,
        PRIMARY KEY (booking_id, seat_id)
      );
    `);

    // Create indexes for better performance
    await client.query('CREATE INDEX IF NOT EXISTS idx_show_id ON seats(show_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_booking_show_id ON bookings(show_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_booking_status ON bookings(status)');

    // Insert a sample show if none exists
    const { rows: shows } = await client.query('SELECT id FROM shows LIMIT 1');
    if (shows.length === 0) {
      const { rows: [show] } = await client.query(
        'INSERT INTO shows (name, description, date) VALUES ($1, $2, $3) RETURNING id',
        ['Sample Show', 'This is a sample show', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)]
      );

      // Insert sample seats
      const seats = [];
      for (let row = 1; row <= 5; row++) {
        for (let seat = 1; seat <= 10; seat++) {
          seats.push(`(${show.id}, ${row}, ${seat})`);
        }
      }
      await client.query(
        `INSERT INTO seats (show_id, row_number, seat_number) VALUES ${seats.join(',')}`
      );
    }

    await client.query('COMMIT');
    console.log('Migrations completed successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error running migrations:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations().catch(console.error);