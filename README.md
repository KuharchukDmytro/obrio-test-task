# Obrio Test Task

Monorepo with three NestJS services:

- `apps/api`: HTTP API, exposed on `http://localhost:8080/api/v1`
- `apps/outbox-worker`: publishes pending outbox events from Postgres to RabbitMQ
- `apps/notification-service`: consumes RabbitMQ user events and schedules push jobs through Redis/BullMQ

## Run Everything

```bash
docker compose up --build
```

The command builds the monorepo, generates the Prisma client, starts Postgres, Redis, and RabbitMQ, applies Prisma migrations, and then starts all application services. No local `.env` file is required for Docker.
Application services connect to Postgres through PgBouncer. Migrations use a direct Postgres connection.

Useful URLs:

- API: `http://localhost:8080/api/v1`
- RabbitMQ management UI: `http://localhost:15672` (`obrio-task-user` / `obrio-task-password`)

Example API request:

```bash
curl -X POST http://localhost:8080/api/v1/user \
  -H 'Content-Type: application/json' \
  -d '{"username":"demo"}'
```

To stop and remove containers:

```bash
docker compose down
```

To also remove persisted Postgres, Redis, and RabbitMQ data:

```bash
docker compose down -v
```

## Local Development

For non-Docker local development, copy `.env.example` to `.env` across apps and packages, start infra from `infra/docker-compose.yml`, then run `pnpm run build` and `pnpm run dev`.
