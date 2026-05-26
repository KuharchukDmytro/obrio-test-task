import { Module } from '@nestjs/common';
import { PushNotificationChannel } from '../push-channel/push-notification.channel';
import { PushChannelModule } from '../push-channel/push-channel.module';
import {
  NOTIFICATION_CHANNELS,
  NotificationChannels,
} from '../types/notification-channel';
import { NotificationDueProcessor } from './notification-due.processor';
import { UserRepositoryModule } from '@obrio-test-task/repositories';

@Module({
  providers: [
    {
      provide: NOTIFICATION_CHANNELS,
      useFactory: (
        pushNotificationChannel: PushNotificationChannel,
      ): NotificationChannels => [pushNotificationChannel],
      inject: [PushNotificationChannel],
    },
    NotificationDueProcessor,
  ],
  imports: [PushChannelModule, UserRepositoryModule],
})
export class NotificationDueModule {}
