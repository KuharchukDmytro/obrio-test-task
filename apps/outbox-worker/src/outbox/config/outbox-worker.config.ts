import { ConfigService } from "@nestjs/config";

export interface OutboxWorkerConfig {
  batchSize: number;
  pollIntervalMs: number;
  maxRetries: number;
  lockTimeoutMs: number;
  baseRetryDelayMs: number;
  maxRetryDelayMs: number;
}

export const createOutboxWorkerConfig = (
  config: ConfigService,
): OutboxWorkerConfig => ({
  batchSize: readPositiveInt(config, "OUTBOX_BATCH_SIZE", 200),
  pollIntervalMs: readPositiveInt(config, "OUTBOX_POLL_INTERVAL_MS", 5000),
  maxRetries: readPositiveInt(config, "OUTBOX_MAX_RETRIES", 10),
  lockTimeoutMs: readPositiveInt(config, "OUTBOX_LOCK_TIMEOUT_MS", 300_000),
  baseRetryDelayMs: readPositiveInt(config, "OUTBOX_BASE_RETRY_DELAY_MS", 500),
  maxRetryDelayMs: readPositiveInt(config, "OUTBOX_MAX_RETRY_DELAY_MS", 60_000),
});

const readPositiveInt = (
  config: ConfigService,
  key: string,
  fallback: number,
): number => {
  const parsed = Number.parseInt(config.get<string>(key) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
