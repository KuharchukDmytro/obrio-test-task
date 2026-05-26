# Running the App

This document is the quickest path for a reviewer to run the system and change runtime settings such as the fake push URL or notification delay.

## What Will Start

The Docker setup starts:

- `api`: HTTP API at `http://localhost:8080/api/v1`
- `outbox-worker`: publishes pending PostgreSQL outbox events to RabbitMQ
- `notification-service`: consumes RabbitMQ events and schedules push jobs through Redis/BullMQ
- PostgreSQL
- PgBouncer
- RabbitMQ
- Redis

No local `.env` file is required for the Docker flow. Runtime defaults are defined in `docker-compose.yml`.

## Configure Push URL and Delay

Before running the app, open `docker-compose.yml` and edit the shared `x-app-env` block.

To use a custom fake push endpoint, change:

```yaml
PUSH_NOTIFICATION_ENDPOINT: https://webhook.site/your-custom-url
```

A reviewer can generate a webhook URL at `https://webhook.site/` and paste it there.

To change how long the app waits before sending the push, change:

```yaml
NOTIFICATION_DUE_DELAY_MS: 86400000
```

Examples:

- `86400000`: 24 hours, production-like default
- `60000`: 1 minute, useful for manual review
- `10000`: 10 seconds, useful for quick local verification
- `0`: send as soon as the notification job is scheduled

## Run Everything

From the repository root:

```bash
docker compose up --build
```

This command builds the monorepo, generates the Prisma client, starts PostgreSQL, Redis, and RabbitMQ, applies Prisma migrations, and starts all application services.

Application services connect to PostgreSQL through PgBouncer. Migrations use a direct PostgreSQL connection.

## Create a User

After the containers are running, create a user:

```bash
curl -X POST http://localhost:8080/api/v1/user \
  -H 'Content-Type: application/json' \
  -d '{"username":"demo"}'
```

The expected API response contains the created user.

After `NOTIFICATION_DUE_DELAY_MS` passes, the notification service sends a POST request to `PUSH_NOTIFICATION_ENDPOINT`.

## Useful URLs

- API: `http://localhost:8080/api/v1`
- RabbitMQ management UI: `http://localhost:15672`

RabbitMQ credentials:

- username: `obrio-task-user`
- password: `obrio-task-password`

## Stop Everything

```bash
docker compose down
```

To also remove persisted PostgreSQL, Redis, and RabbitMQ data:

```bash
docker compose down -v
```

## Local Development

For non-Docker local development:

1. Copy `.env.example` to `.env` across apps and packages if local env examples are present.
2. Start infrastructure from `infra/docker-compose.yml`.
3. Build the project.
4. Start the dev processes.

```bash
pnpm run build
pnpm run dev
```
