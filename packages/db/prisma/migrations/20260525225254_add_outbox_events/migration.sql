-- CreateTable
CREATE TABLE "outbox_events" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "aggregateId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "nextRetryAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "processed_events" (
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "processed_events_pkey" PRIMARY KEY ("eventId")
);

ALTER TABLE "outbox_events"
ADD CONSTRAINT "outbox_events_status_check"
CHECK ("status" IN ('pending', 'processing', 'published', 'failed'));

ALTER TABLE "outbox_events"
ADD CONSTRAINT "outbox_events_retry_count_check"
CHECK ("retryCount" >= 0);

-- Fast worker lookup for due pending events.
CREATE INDEX "outbox_events_pending_idx"
ON "outbox_events" ("nextRetryAt", "createdAt")
WHERE "status" = 'pending';

-- Supports ordering due work by insertion time after the pending filter.
CREATE INDEX "outbox_events_pending_created_idx"
ON "outbox_events" ("createdAt")
WHERE "status" = 'pending';

-- Fast recovery of stuck processing locks.
CREATE INDEX "outbox_events_processing_locked_idx"
ON "outbox_events" ("lockedAt")
WHERE "status" = 'processing';

-- Useful for troubleshooting and aggregate-scoped event inspection.
CREATE INDEX "outbox_events_aggregate_idx"
ON "outbox_events" ("aggregateId", "createdAt");

CREATE INDEX "outbox_events_event_type_created_idx"
ON "outbox_events" ("eventType", "createdAt");

CREATE INDEX "processed_events_event_type_processed_idx"
ON "processed_events" ("eventType", "processedAt");

-- Wake outbox workers immediately when new events are inserted. Polling remains
-- the durable fallback because LISTEN/NOTIFY notifications are not persisted.
CREATE OR REPLACE FUNCTION notify_outbox_event()
RETURNS trigger AS $$
BEGIN
  PERFORM pg_notify('outbox_events', NEW."id"::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "outbox_events_notify_trigger"
AFTER INSERT ON "outbox_events"
FOR EACH ROW
WHEN (NEW."status" = 'pending')
EXECUTE FUNCTION notify_outbox_event();
