import { z } from 'zod';

const optionalPositiveInt = (fallback: number) =>
  z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().positive().default(fallback),
  );

const outboxWorkerEnvSchema = z.object({
  DATABASE_URL: z.url(),
  DIRECT_DATABASE_URL: z.url(),
  RABBITMQ_URL: z.url(),
  OUTBOX_BATCH_SIZE: optionalPositiveInt(200),
  OUTBOX_POLL_INTERVAL_MS: optionalPositiveInt(5000),
  OUTBOX_MAX_RETRIES: optionalPositiveInt(10),
  OUTBOX_LOCK_TIMEOUT_MS: optionalPositiveInt(300_000),
  OUTBOX_BASE_RETRY_DELAY_MS: optionalPositiveInt(500),
  OUTBOX_MAX_RETRY_DELAY_MS: optionalPositiveInt(60_000),
  RABBITMQ_USER_EVENTS_RETRY_DELAY_MS: optionalPositiveInt(5000),
});

export type OutboxWorkerEnvironment = z.infer<typeof outboxWorkerEnvSchema>;

export function validateOutboxWorkerEnv(
  config: Record<string, unknown>,
): OutboxWorkerEnvironment {
  return outboxWorkerEnvSchema.parse(config);
}

function emptyStringToUndefined(value: unknown): unknown {
  return value === '' ? undefined : value;
}
