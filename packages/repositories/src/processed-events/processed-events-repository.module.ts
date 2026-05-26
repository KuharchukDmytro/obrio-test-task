import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { PROCESSED_EVENTS_REPOSITORY } from "./processed-events.repository.interface.js";
import { PrismaProcessedEventsRepository } from "./prisma-processed-events.repository.js";

@Module({
  imports: [PrismaModule],
  providers: [
    {
      provide: PROCESSED_EVENTS_REPOSITORY,
      useClass: PrismaProcessedEventsRepository,
    },
  ],
  exports: [PROCESSED_EVENTS_REPOSITORY],
})
export class ProcessedEventsRepositoryModule {}
