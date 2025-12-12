import { Redis } from 'ioredis';
import { env } from './env';

export const redis = new Redis(env.redisUrl);

export async function redisHealthCheck(): Promise<void> {
  await redis.ping();
}
