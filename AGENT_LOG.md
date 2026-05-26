# Agent Log

This file documents how AI coding agents were used during the implementation of this test task.

## Agents Used

- OpenAI Codex coding agent
- Antigravity Gemini/Claude agents when Codex limits were reached
- GPT-5.5 with thinking in regular chat for early architecture validation

## My Ownership Before Agent Work

Before asking coding agents to implement anything, I defined the main direction of the project:

- service boundaries: API, notification service
- core stack: NestJS, PostgreSQL, RabbitMQ, Redis/BullMQ, Prisma, Docker
- expected request flow from user creation to delayed push delivery
- acceptance criteria for the test task
- initial monorepo structure and app boundaries

I used GPT-5.5 in regular chat to challenge and validate this direction. That discussion helped point out edge cases, possible bottlenecks, and rough implementation risks.

After that, I manually created the basic monorepo and initialized the apps.

## Project Setup

Once the basic structure existed, I used an agent to draft and iterate on the dependency setup and `turbo.json` configuration.

The `db` package was mostly copied manually from another project. I often use this approach in monorepos and already had a ready-to-use Prisma/database setup.

I reviewed the generated package setup manually because some early agent output had issues with `pnpm` workspace behavior and environment loading.

## Main Implementation

I enabled Plan mode and gave the agent the implementation plan and asked it to inspect the current project structure and draft the first implementation of the main flow:

- user creation API
- PostgreSQL persistence
- RabbitMQ event publishing
- notification service consumer
- delayed notification scheduling
- push delivery through a fake webhook

The first working version required several back-and-forth iterations before acceptance.
Also it had a simpler event publishing flow. It did not yet have the final transactional outbox design.

## Review Loop

After the first working version, I added a custom reusable review skill (not the default Codex review skill). It included the task details, expected evaluation criteria, and test-specific concerns.

I used that skill to review the codebase/flow/architecture several times. The review focused on:

- reliability under service crashes
- NestJS module structure
- duplicated code
- scalability bottlenecks
- RabbitMQ and Redis failure behavior
- database consistency
- general best practices

After each review, I decided which suggestions were useful and which were too generic, unnecessary or not aligned with the task. Most accepted changes were implemented with agent assistance, but all changes were reviewed manually.

One important change introduced during this review loop was the transactional outbox. After reviewing reliability problems and crash scenarios, I changed the design so user creation and outbox event creation happen in one PostgreSQL transaction, and a separate outbox worker publishes events to RabbitMQ.

## Dockerization

I used the agent to draft and iterate on Docker support.

The final check was a manual full cleanup and fresh start to make sure the reviewer can run the entire system with one command:

```bash
docker compose up --build
```

I also verified that migrations run, services start, and the app can process a user creation request from a clean state.

## Stress Testing and Performance Work

After Dockerization, I configured a PostgreSQL MCP tool with read-only access. This allowed the agent to inspect database records and metrics during performance review without being able to mutate data.

I used the agent to run `k6` stress-test scenarios with different concurrency levels:

- 50 virtual users
- 100 virtual users
- 250 virtual users
- 500 virtual users

The agent helped collect and summarize results, but I reviewed the conclusions manually. During this phase, several improvements were made:

- added PgBouncer
- split PgBouncer pools for API and workers
- adjusted RabbitMQ event prefetch amount
- added more service replicas

Also I used an agent to generate a benchmark report with the obtained results. Then I reviewed it against the observed behavior, PostgreSQL metrics, and records.

## Documentation

Near the end, I used the agent to walk through the codebase in the same order as a real request flows through the system.

The agent helped draft documentation for:

- running the app
- architecture
- reliability behavior

I then reviewed and refined the docs. The first documentation pass contained duplicated sections, so I consolidated it into fewer files with clearer ownership:

- `docs/running.md`
- `docs/architecture.md`
- `docs/reliability.md`

## Where Agents Helped Most

Agents were most useful for:

- drafting repetitive NestJS module/provider wiring
- iterating on RabbitMQ and BullMQ integration code
- implementing the outbox worker after the design was introduced during review
- implementing packages structure and configuration
- producing candidate fixes during review loops
- drafting Docker configuration
- helping run and summarize load-test scenarios
- drafting documentation that I later refined

## Where Agents Were Wrong Or Needed Correction

Not all agent output was directly usable. Specific issues included:

- incorrect or incomplete environment-loading
- Docker Compose setups that did not cleanly start all services at first
- overly generic architecture advice that did not fit the requirements
- duplicated documentation content across multiple files
- suggestions that needed manual review before being applied to database migrations

## Final Summary

AI agents accelerated implementation, review, and documentation, but they did not own the solution. I defined the architecture direction, decided which suggestions to accept, validated crash/retry behavior, reviewed migrations and Docker behavior, checked benchmark conclusions, and performed the final acceptance of the project.
