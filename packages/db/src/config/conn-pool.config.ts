import type { PoolConfig } from 'pg';
import {
  CONNECTION_POOL_CONN_LIMIT,
  CONNECTION_POOL_CONN_TIMEOUT,
  CONNECTION_POOL_IDLE_TIMEOUT,
} from '../constants/index.js';

export function createConnectionPoolConfig(): PoolConfig {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL must be set before creating a Prisma client');
  }

  return {
    connectionString,
    idleTimeoutMillis: CONNECTION_POOL_IDLE_TIMEOUT,
    connectionTimeoutMillis: CONNECTION_POOL_CONN_TIMEOUT,
    max: CONNECTION_POOL_CONN_LIMIT,
  };
}
