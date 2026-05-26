import { z } from 'zod';

const optionalPositiveInt = (fallback: number) =>
  z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().positive().default(fallback),
  );

const optionalNonNegativeInt = (fallback: number) =>
  z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().nonnegative().default(fallback),
  );

const notificationEnvSchema = z.object({
  DATABASE_URL: z.url(),
  REDIS_URL: z.preprocess(
    emptyStringToUndefined,
    z.url().default('redis://localhost:6379'),
  ),
  RABBITMQ_URL: z.url(),
  RABBITMQ_USER_EVENTS_PREFETCH_COUNT: optionalPositiveInt(50),
  PUSH_NOTIFICATION_ENDPOINT: z.url(),
  NOTIFICATION_DUE_DELAY_MS: optionalNonNegativeInt(86_400_000),
  RABBITMQ_USER_EVENTS_MAX_ATTEMPTS: optionalPositiveInt(5),
  RABBITMQ_USER_EVENTS_RETRY_DELAY_MS: optionalPositiveInt(5000),
});

export type NotificationEnvironment = z.infer<typeof notificationEnvSchema>;

export function validateNotificationEnv(
  config: Record<string, unknown>,
): NotificationEnvironment {
  return notificationEnvSchema.parse(config);
}

function emptyStringToUndefined(value: unknown): unknown {
  return value === '' ? undefined : value;
}
