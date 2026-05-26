import { z } from 'zod';
import {
  CONNECTION_POOL_CONN_LIMIT,
  CONNECTION_POOL_CONN_TIMEOUT,
  CONNECTION_POOL_IDLE_TIMEOUT,
} from '../constants/index.js';

const optionalPositiveInt = (fallback: number) =>
  z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().positive().default(fallback),
  );

const dbEnvSchema = z.object({
  DATABASE_URL: z.url(),
  DB_POOL_MAX: optionalPositiveInt(CONNECTION_POOL_CONN_LIMIT),
  DB_POOL_IDLE_TIMEOUT_MS: optionalPositiveInt(CONNECTION_POOL_IDLE_TIMEOUT),
  DB_POOL_CONNECTION_TIMEOUT_MS: optionalPositiveInt(
    CONNECTION_POOL_CONN_TIMEOUT,
  ),
});

export type DbEnvironment = z.infer<typeof dbEnvSchema>;

export function validateDbEnv(config: Record<string, unknown>): DbEnvironment {
  return dbEnvSchema.parse(config);
}

function emptyStringToUndefined(value: unknown): unknown {
  return value === '' ? undefined : value;
}
