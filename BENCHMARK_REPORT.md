# Benchmark Report

Date: 2026-05-26

## Scope

This report covers host-native `k6` load tests against the containerized stack.

Stack shape:

- API: 1 replica
- notification-service: 3 replicas
- outbox-worker: 3 replicas
- Postgres: 17
- PgBouncer: split API and worker pools
- Redis: 7
- RabbitMQ: 3-management-alpine
- nginx: removed

Each profile used a clean environment:

1. `docker compose down -v --remove-orphans`
2. remove `obrio-test-task-app` image
3. `docker compose up -d --build --force-recreate`
4. smoke-test API
5. wait 15 seconds for services to settle
6. run host-native `k6`
7. wait until outbox and notification processing fully drain

Each profile used 10,000 HTTP POST requests to `POST /api/v1/user`.

## HTTP Results

| VUs | Requests | Success | Failed | Throughput |       Avg |    Median |       p90 |       p95 |        Max |
| --: | -------: | ------: | -----: | ---------: | --------: | --------: | --------: | --------: | ---------: |
|  50 |   10,000 |  10,000 |      0 |  822 req/s |  60.59 ms |  57.14 ms |  79.57 ms |  89.09 ms |  181.44 ms |
| 100 |   10,000 |  10,000 |      0 |  794 req/s | 125.31 ms | 120.39 ms | 161.02 ms | 173.61 ms |  393.12 ms |
| 250 |   10,000 |  10,000 |      0 |  826 req/s | 298.95 ms | 280.60 ms | 372.84 ms | 401.12 ms |  907.91 ms |
| 500 |   10,000 |  10,000 |      0 |  800 req/s | 611.65 ms | 589.63 ms | 741.87 ms | 818.31 ms | 1529.32 ms |

## Event Counts

| VUs |  Users | Outbox Events | Published | Processed | Pending | Processing | Failed |
| --: | -----: | ------------: | --------: | --------: | ------: | ---------: | -----: |
|  50 | 10,000 |        10,000 |    10,000 |    10,000 |       0 |          0 |      0 |
| 100 | 10,000 |        10,000 |    10,000 |    10,000 |       0 |          0 |      0 |
| 250 | 10,000 |        10,000 |    10,000 |    10,000 |       0 |          0 |      0 |
| 500 | 10,000 |        10,000 |    10,000 |    10,000 |       0 |          0 |      0 |

## Event Latency

| VUs | user -> outbox p50 | user -> outbox p95 | outbox -> RabbitMQ p50 | outbox -> RabbitMQ p95 | RabbitMQ publish -> processed p50 | RabbitMQ publish -> processed p95 | user -> processed p50 | user -> processed p95 |
| --: | -----------------: | -----------------: | ---------------------: | ---------------------: | --------------------------------: | --------------------------------: | --------------------: | --------------------: |
|  50 |               1 ms |               4 ms |                  14 ms |                  24 ms |                              2 ms |                              7 ms |                 17 ms |                 30 ms |
| 100 |               1 ms |               4 ms |                  14 ms |                  24 ms |                              2 ms |                              8 ms |                 18 ms |                 30 ms |
| 250 |               1 ms |               4 ms |                  14 ms |                  23 ms |                              2 ms |                              8 ms |                 17 ms |                 29 ms |
| 500 |               1 ms |               4 ms |                  14 ms |                  23 ms |                              2 ms |                              9 ms |                 18 ms |                 31 ms |

Max event latencies:

| VUs | user -> outbox max | outbox -> RabbitMQ max | RabbitMQ publish -> processed max | user -> processed max | batch drain |
| --: | -----------------: | ---------------------: | --------------------------------: | --------------------: | ----------: |
|  50 |              22 ms |                  53 ms |                            139 ms |                151 ms |     12.15 s |
| 100 |              29 ms |                  50 ms |                            120 ms |                137 ms |     12.60 s |
| 250 |              32 ms |                  46 ms |                            172 ms |                180 ms |     12.09 s |
| 500 |              45 ms |                  69 ms |                            133 ms |                139 ms |     12.48 s |

## Database And Pool Health

Runtime log checks for each measured window found no matches for:

```text
too many, error, failed, timeout, dead queue, panic, fatal, lock wait,
connection refused, ECONN, wrong password
```

No connection exhaustion, PgBouncer queueing errors, stuck outbox rows, failed outbox rows, or unprocessed events were observed.

## Analysis

The event pipeline is healthy. Outbox creation, RabbitMQ publish, and notification-service processing stay low-latency even at 500 VUs. The p95 end-to-end event latency remains around 30 ms, and all 10,000 events are published and processed in every profile.

The HTTP path is the bottleneck. Throughput stays roughly flat around 800 req/s after 50 VUs, while latency rises almost linearly with concurrency:

- 50 VUs: p95 89 ms
- 100 VUs: p95 174 ms
- 250 VUs: p95 401 ms
- 500 VUs: p95 818 ms

The likely bottleneck is the single API process plus local Docker Desktop networking and runtime scheduling.

## Conclusion

The infrastructure and asynchronous event path are stable. The system processes all events correctly, with no stuck rows and no DB connection problems.

For local host-native load:

- 50 VUs is within the target: avg 61 ms, p95 89 ms.
- 100 VUs exceeds a strict 100 ms p95 target: avg 125 ms, p95 174 ms.
- 250 and 500 VUs are throughput/queueing stress tests for a single API process, not normal low-latency operating points.
