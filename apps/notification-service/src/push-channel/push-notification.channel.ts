import { Inject, Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { NotificationChannel } from '../types/notification-channel';
import { PUSH_NOTIFICATION_QUEUE } from './constants/job.constant';
import { PushNotificationJobData } from './types/push-notification-job-data.type';
import { getPushNotificationJobId } from './utils/get-push-notification-job-id';
import { SEND_PUSH_NOTIFICATION_JOB_TOKEN } from './providers/tokens';

@Injectable()
export class PushNotificationChannel implements NotificationChannel {
  constructor(
    @InjectQueue(PUSH_NOTIFICATION_QUEUE)
    private readonly pushQueue: Queue<PushNotificationJobData>,
    @Inject(SEND_PUSH_NOTIFICATION_JOB_TOKEN)
    private readonly jobName: string,
  ) {}

  enqueue(userId: string): Promise<void> {
    return this.pushQueue
      .add(
        this.jobName,
        { userId },
        {
          jobId: getPushNotificationJobId(userId),
          attempts: 5,
          backoff: {
            type: 'exponential',
            delay: 5_000,
          },
        },
      )
      .then(() => undefined);
  }
}
