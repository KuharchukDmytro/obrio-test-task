import { z } from 'zod';

const apiEnvSchema = z.object({
  DATABASE_URL: z.url(),
  PORT: z.coerce.number().int().min(1).max(65_535),
});

export type ApiEnvironment = z.infer<typeof apiEnvSchema>;

export function validateApiEnv(
  config: Record<string, unknown>,
): ApiEnvironment {
  return apiEnvSchema.parse(config);
}
