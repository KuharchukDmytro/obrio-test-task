export const OUTBOX_REPOSITORY = Symbol("OUTBOX_REPOSITORY");

export const OUTBOX_STATUS = {
  PENDING: "pending",
  PROCESSING: "processing",
  PUBLISHED: "published",
  FAILED: "failed",
} as const;

export type OutboxStatus = (typeof OUTBOX_STATUS)[keyof typeof OUTBOX_STATUS];

export type JsonPayload = Record<string, unknown>;

export type OutboxEventEntity = {
  id: string;
  eventType: string;
  aggregateId: string;
  payload: JsonPayload;
  status: OutboxStatus;
  retryCount: number;
  nextRetryAt: Date | null;
  createdAt: Date;
  publishedAt: Date | null;
  lockedAt: Date | null;
};

export interface OutboxRepository {
  claimPendingBatch(batchSize: number): Promise<OutboxEventEntity[]>;
  markPublished(eventId: string): Promise<void>;
  markRetryableFailure(eventId: string, nextRetryAt: Date): Promise<void>;
  markFailed(eventId: string): Promise<void>;
  releaseStaleProcessing(lockTimeoutMs: number): Promise<number>;
}
