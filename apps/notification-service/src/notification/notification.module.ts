import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { NOTIFICATION_DUE_QUEUE } from 'types/notification-due';
import { NotificationDueModule } from '../notification-due/notification-due.module';
import { NOTIFICATION_DUE_DELAY_MS } from './constants/delay.constant';
import {
  NOTIFICATION_DUE_DELAY_TOKEN,
  NOTIFICATION_DUE_JOB_NAME_TOKEN,
} from './providers/tokens';
import { NOTIFICATION_DUE_JOB_NAME } from './constants/job.constant';

@Module({
  providers: [
    NotificationService,
    {
      useValue: NOTIFICATION_DUE_DELAY_MS,
      provide: NOTIFICATION_DUE_DELAY_TOKEN,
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
  ],
})
export class NotificationModule {}
