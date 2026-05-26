# Architecture

The system is a NestJS monorepo made of three application services and shared infrastructure packages. Services do not call each other directly. User-created events move through PostgreSQL outbox records and RabbitMQ messages.

## Services

### `apps/api`

Exposes `POST /api/v1/user`.

The API validates the username and delegates user creation to `UserCreationRepository`, which writes the `User` row and the `user.created` outbox event.

### `apps/outbox-worker`

Publishes pending outbox events from PostgreSQL to RabbitMQ.

The worker wakes up from PostgreSQL `LISTEN/NOTIFY` and also polls periodically as a fallback.

### `apps/notification-service`

Consumes `user.created` messages from RabbitMQ.

The RabbitMQ controller passes payloads to `UserCreatedEventHandler` and delegates ACK/NACK/dead-letter behavior to `RabbitmqUserEventsDeliveryService`.

The service schedules a delayed BullMQ job. When the delay expires, it fans out to configured notification channels. The current channel is push, implemented through `PushNotificationChannel` and `HttpPushProvider`.

## Shared Packages

- `packages/db`: Prisma client, schema, migrations, and database configuration helpers.
- `packages/repositories`: repository interfaces and Prisma implementations.
- `packages/events`: shared event names, queue names, and RabbitMQ queue options.
- `packages/rabbitmq`: reusable RabbitMQ confirm-channel connection provider.

## End-to-End Flow

1. A client sends `POST /api/v1/user`.
2. The API creates the user and a `user.created` outbox event.
3. PostgreSQL notifies outbox workers that a new event exists.
4. An outbox worker claims the event and publishes it to RabbitMQ queue `user_events`.
5. The outbox worker marks the event as `published`.
6. `notification-service` consumes the `user.created` message.
7. `UserCreatedEventHandler` schedules a BullMQ delayed job.
8. After `NOTIFICATION_DUE_DELAY_MS`, `NotificationDueProcessor` fans out to notification channels.
9. `PushNotificationProcessor` sends the fake push request to `PUSH_NOTIFICATION_ENDPOINT`.

## Event Payload

The `user.created` payload contains:

- `eventId`
- `eventType`
- `userId`
- `createdAt`

The notification due time is calculated as `createdAt + NOTIFICATION_DUE_DELAY_MS`.
