import { Global, Module } from '@nestjs/common';
import { createPrismaClient } from '@obrio-test-task/db';

export const PRISMA_CLIENT = Symbol('PRISMA_CLIENT');

@Global()
@Module({
  providers: [
    {
      provide: PRISMA_CLIENT,
      useFactory: createPrismaClient,
    },
  ],
  exports: [PRISMA_CLIENT],
})
export class PrismaModule {}
