import { Global, Module } from '@nestjs/common';
import { PrismaClientProvider } from './prisma-client.provider.js';

export const PRISMA_CLIENT = Symbol('PRISMA_CLIENT');

@Global()
@Module({
  providers: [
    PrismaClientProvider,
    {
      provide: PRISMA_CLIENT,
      useFactory: (provider: PrismaClientProvider) => provider.client,
      inject: [PrismaClientProvider],
    },
  ],
  exports: [PRISMA_CLIENT],
})
export class PrismaModule {}
