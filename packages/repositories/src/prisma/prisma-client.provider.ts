import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createPrismaClient } from '@obrio-test-task/db';

export type PrismaClient = ReturnType<typeof createPrismaClient>;

@Injectable()
export class PrismaClientProvider implements OnModuleDestroy {
  readonly client: PrismaClient = createPrismaClient();

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}
