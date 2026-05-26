import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OutboxRepositoryModule } from '@obrio-test-task/repositories';
import { createOutboxWorkerConfig } from './config/outbox-worker.config';
import { OutboxWorkerService } from './outbox-worker.service';
import { PostgresListenerService } from './postgres-listener.service';
import { OUTBOX_WORKER_CONFIG_TOKEN } from './providers/tokens';
import { RabbitmqConfirmChannelProvider } from './rabbitmq/rabbitmq-confirm-channel.provider';
import { RabbitmqConfirmPublisherService } from './rabbitmq-confirm-publisher.service';

@Module({
  imports: [OutboxRepositoryModule],
  providers: [
    OutboxWorkerService,
    PostgresListenerService,
    RabbitmqConfirmChannelProvider,
    RabbitmqConfirmPublisherService,
    {
      provide: OUTBOX_WORKER_CONFIG_TOKEN,
      inject: [ConfigService],
      useFactory: createOutboxWorkerConfig,
    },
  ],
})
export class OutboxModule {}
