import request from 'supertest';
import { env } from '../src/config/env';
import '../src/index';

const BASE_URL = `http://localhost:${env.port}`;

async function createUser() {
  const res = await request(BASE_URL)
    .post('/admin/users')
    .send({ name: 'Test User' });
  return res.body.id as string;
}

async function createShow(totalSeats = 1) {
  const res = await request(BASE_URL)
    .post('/admin/shows')
    .send({
      title: 'Concurrency Test Show',
      type: 'clinic',
      start_time: new Date().toISOString(),
      total_seats: totalSeats,
    });
  return res.body.id as string;
}

describe('booking concurrency', () => {
  it('should not overbook the same seat under concurrent requests', async () => {
    const user1 = await createUser();
    const user2 = await createUser();
    const showId = await createShow(1);

    const seatNumber = '1';

    const [res1, res2] = await Promise.all([
      request(BASE_URL).post(`/shows/${showId}/book`).send({ userId: user1, seats: [seatNumber] }),
      request(BASE_URL).post(`/shows/${showId}/book`).send({ userId: user2, seats: [seatNumber] }),
    ]);

    const statuses = [res1.status, res2.status].sort();

    expect(statuses).toEqual([201, 409]);
  }, 20000);
});
