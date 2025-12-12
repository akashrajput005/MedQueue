import { dbPool } from '../config/db';
import { QueryResult } from 'pg';

export interface CreateUserInput {
  name: string;
  contact?: string;
}

export async function createUser(input: CreateUserInput): Promise<QueryResult> {
  const { name, contact } = input;
  return dbPool.query(
    `INSERT INTO users (name, contact)
     VALUES ($1, $2)
     RETURNING *`,
    [name, contact || null]
  );
}
