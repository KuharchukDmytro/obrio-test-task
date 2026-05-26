import { Inject, Injectable } from "@nestjs/common";
import { createPrismaClient } from "@obrio-test-task/db";
import { PRISMA_CLIENT } from "../prisma/prisma.module.js";
import {
  OUTBOX_STATUS,
  OutboxEventEntity,
  OutboxRepository,
} from "./outbox.repository.interface.js";

type PrismaClient = ReturnType<typeof createPrismaClient>;

@Injectable()
export class PrismaOutboxRepository implements OutboxRepository {
  constructor(
    @Inject(PRISMA_CLIENT)
    private readonly prisma: PrismaClient,
  ) {}

  async claimPendingBatch(batchSize: number): Promise<OutboxEventEntity[]> {
    return this.prisma.$queryRaw<OutboxEventEntity[]>`
      UPDATE "outbox_events"
      SET
        "status" = ${OUTBOX_STATUS.PROCESSING},
        "lockedAt" = now()
      WHERE "id" IN (
        SELECT "id"
        FROM "outbox_events"
        WHERE
          "status" = ${OUTBOX_STATUS.PENDING}
          AND ("nextRetryAt" IS NULL OR "nextRetryAt" <= now())
        ORDER BY "createdAt"
        LIMIT ${batchSize}
        FOR UPDATE SKIP LOCKED
      )
      RETURNING
        "id",
        "eventType",
        "aggregateId",
        "payload",
        "status",
        "retryCount",
        "nextRetryAt",
        "createdAt",
        "publishedAt",
        "lockedAt"
    `;
  }

  async markPublished(eventId: string): Promise<void> {
    await this.prisma.outboxEvent.update({
      where: { id: eventId },
      data: {
        status: OUTBOX_STATUS.PUBLISHED,
        publishedAt: new Date(),
        lockedAt: null,
      },
    });
  }

  async markRetryableFailure(
    eventId: string,
    nextRetryAt: Date,
  ): Promise<void> {
    await this.prisma.outboxEvent.update({
      where: { id: eventId },
      data: {
        status: OUTBOX_STATUS.PENDING,
        retryCount: { increment: 1 },
        nextRetryAt,
        lockedAt: null,
      },
    });
  }

  async markFailed(eventId: string): Promise<void> {
    await this.prisma.outboxEvent.update({
      where: { id: eventId },
      data: {
        status: OUTBOX_STATUS.FAILED,
        retryCount: { increment: 1 },
        nextRetryAt: null,
        lockedAt: null,
      },
    });
  }

  async releaseStaleProcessing(lockTimeoutMs: number): Promise<number> {
    const lockDeadline = new Date(Date.now() - lockTimeoutMs);
    const result = await this.prisma.outboxEvent.updateMany({
      where: {
        status: OUTBOX_STATUS.PROCESSING,
        lockedAt: { lt: lockDeadline },
      },
      data: {
        status: OUTBOX_STATUS.PENDING,
        nextRetryAt: new Date(),
        lockedAt: null,
      },
    });

    return result.count;
  }
}
