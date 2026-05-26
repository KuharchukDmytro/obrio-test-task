# Reliability

## Transactional Outbox

In the requirements there was no info if event send must be guaranteed or just "best effort".

So I decided to use transactional outbox pattern for user creation to guarantee that event will be sent even if RabbitMQ is not available.

The API writes the user and the `user.created` event in the same PostgreSQL transaction. This prevents the failure where the database write succeeds but the event publish fails before RabbitMQ receives the message.

## Concurrent Outbox Workers

Outbox workers use PostgreSQL row locking:

```sql
FOR UPDATE SKIP LOCKED
```

This allows multiple worker replicas to claim different pending events without processing the same outbox row at the same time.

## Publisher Confirms

The outbox worker publishes through a RabbitMQ confirm channel. An outbox event is marked as `published` only after RabbitMQ confirms the publish.

## Outbox Retries

Failed outbox publication attempts are retried with exponential backoff and jitter.

Important statuses:

- `pending`: ready to be claimed.
- `processing`: claimed by a worker.
- `published`: confirmed by RabbitMQ.
- `failed`: retry limit reached.

Stale `processing` locks are released after `OUTBOX_LOCK_TIMEOUT_MS`.

## RabbitMQ Consumer Retries

The notification service consumes messages with manual ACK/NACK.

On handler failure:

1. The delivery service checks the current RabbitMQ delivery attempt.
2. If attempts remain, it NACKs without requeueing.
3. RabbitMQ dead-letters the message to the retry queue.
4. The retry queue waits for its TTL.
5. RabbitMQ dead-letters the message back to the main queue.

When the max attempt count is reached, the service publishes the message to `user_events.dead` and ACKs the original message.

## Idempotency

The notification service stores handled event IDs in `processed_events`.

This protects the service from repeated RabbitMQ deliveries of the same domain event. If the same `eventId` is received again, the event is skipped and ACKed.

BullMQ job IDs are also deterministic:

- notification due jobs are keyed by user ID
- push notification jobs are keyed by user ID

This helps avoid duplicate jobs for the same user while the corresponding BullMQ job exists.

## Delivery Semantics

The system is designed around at-least-once delivery.

That means duplicate messages may happen, and consumers must be idempotent. The current implementation handles duplicate `user.created` events through the `processed_events` table.
