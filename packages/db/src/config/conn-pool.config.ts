import type { PoolConfig } from 'pg';
import { validateDbEnv } from './env.validation.js';

export function createConnectionPoolConfig(): PoolConfig {
  const env = validateDbEnv(process.env);

  return {
    connectionString: env.DATABASE_URL,
    idleTimeoutMillis: env.DB_POOL_IDLE_TIMEOUT_MS,
    connectionTimeoutMillis: env.DB_POOL_CONNECTION_TIMEOUT_MS,
    max: env.DB_POOL_MAX,
  };
}
