import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { HttpPushProvider } from './providers/implementations/http-push.provider';
import { PushNotificationProcessor } from './push-notification.processor';
import { PushNotificationChannel } from './push-notification.channel';
import {
  PUSH_NOTIFICATION_QUEUE,
  SEND_PUSH_NOTIFICATION_JOB,
} from './constants/job.constant';
import {
  PUSH_PROVIDER_TOKEN,
  SEND_PUSH_NOTIFICATION_JOB_TOKEN,
} from './providers/tokens';

@Module({
  providers: [
    { provide: PUSH_PROVIDER_TOKEN, useClass: HttpPushProvider },
    {
      provide: SEND_PUSH_NOTIFICATION_JOB_TOKEN,
      useValue: SEND_PUSH_NOTIFICATION_JOB,
    },
    PushNotificationProcessor,
    PushNotificationChannel,
  ],
  imports: [BullModule.registerQueue({ name: PUSH_NOTIFICATION_QUEUE })],
  exports: [PushNotificationChannel],
})
export class PushChannelModule {}
