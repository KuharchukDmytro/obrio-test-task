import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OUTBOX_REPOSITORY } from './outbox.repository.interface.js';
import { PrismaOutboxRepository } from './prisma-outbox.repository.js';

@Module({
  imports: [PrismaModule],
  providers: [
    {
      provide: OUTBOX_REPOSITORY,
      useClass: PrismaOutboxRepository,
    },
  ],
  exports: [OUTBOX_REPOSITORY],
})
export class OutboxRepositoryModule {}
