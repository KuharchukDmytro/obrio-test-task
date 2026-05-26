import { Inject, Injectable } from "@nestjs/common";
import { createPrismaClient } from "@obrio-test-task/db";
import { PRISMA_CLIENT } from "../prisma/prisma.module.js";
import { ProcessedEventsRepository } from "./processed-events.repository.interface.js";

type PrismaClient = ReturnType<typeof createPrismaClient>;

@Injectable()
export class PrismaProcessedEventsRepository
  implements ProcessedEventsRepository
{
  constructor(
    @Inject(PRISMA_CLIENT)
    private readonly prisma: PrismaClient,
  ) {}

  async hasProcessed(eventId: string): Promise<boolean> {
    const event = await this.prisma.processedEvent.findUnique({
      where: { eventId },
      select: { eventId: true },
    });

    return event !== null;
  }

  async tryMarkProcessed(
    eventId: string,
    eventType: string,
  ): Promise<boolean> {
    const result = await this.prisma.processedEvent.createMany({
      data: [{ eventId, eventType }],
      skipDuplicates: true,
    });

    return result.count === 1;
  }
}
