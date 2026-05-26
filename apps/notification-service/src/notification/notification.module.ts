import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { ProcessedEventsRepositoryModule } from '@obrio-test-task/repositories';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { NOTIFICATION_DUE_QUEUE } from '../types/notification-due';
import { NotificationDueModule } from '../notification-due/notification-due.module';
import {
  NOTIFICATION_DUE_DELAY_TOKEN,
  NOTIFICATION_DUE_JOB_NAME_TOKEN,
} from './providers/tokens';
import { NOTIFICATION_DUE_JOB_NAME } from './constants/job.constant';
import { NOTIFICATION_DUE_DELAY_MS } from 'src/notification/constants/delay.constant';
import { RabbitmqUserEventsDeliveryService } from './rabbitmq/rabbitmq-user-events-delivery.service';
import { RabbitmqUserEventsService } from './rabbitmq/rabbitmq-user-events.service';
import { UserCreatedEventHandler } from './user-created-event.handler';

@Module({
  providers: [
    NotificationService,
    UserCreatedEventHandler,
    RabbitmqUserEventsService,
    RabbitmqUserEventsDeliveryService,
    {
      provide: NOTIFICATION_DUE_DELAY_TOKEN,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const delay = Number.parseInt(
          config.get<string>('NOTIFICATION_DUE_DELAY_MS') ??
            String(NOTIFICATION_DUE_DELAY_MS),
          10,
        );

        return Number.isFinite(delay) && delay >= 0
          ? delay
          : NOTIFICATION_DUE_DELAY_MS;
      },
    },
    {
      useValue: NOTIFICATION_DUE_JOB_NAME,
      provide: NOTIFICATION_DUE_JOB_NAME_TOKEN,
    },
  ],
  controllers: [NotificationController],
  imports: [
    BullModule.registerQueue({ name: NOTIFICATION_DUE_QUEUE }),
    NotificationDueModule,
    ProcessedEventsRepositoryModule,
  ],
})
export class NotificationModule {}
