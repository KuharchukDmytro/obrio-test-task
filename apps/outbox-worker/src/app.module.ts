import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateOutboxWorkerEnv } from './config/env.validation';
import { OutboxModule } from './outbox/outbox.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateOutboxWorkerEnv,
    }),
    OutboxModule,
  ],
})
export class AppModule {}
