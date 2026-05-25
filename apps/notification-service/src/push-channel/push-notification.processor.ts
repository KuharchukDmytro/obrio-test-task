import { Inject, Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { IPushProvider } from './providers/push-provider.interface';
import { PUSH_NOTIFICATION_QUEUE } from './constants/job.constant';
import { PushNotificationJobData } from './types/push-notification-job-data.type';
import { PUSH_PROVIDER_TOKEN } from './providers/tokens';

@Processor(PUSH_NOTIFICATION_QUEUE)
export class PushNotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(PushNotificationProcessor.name);

  constructor(
    @Inject(PUSH_PROVIDER_TOKEN) private readonly pushProvider: IPushProvider,
  ) {
    super();
  }

  async process(job: Job<PushNotificationJobData>): Promise<void> {
    this.logger.log(
      `Sending push notification for user ${job.data.userId} (attempt ${job.attemptsMade + 1})`,
    );

    await this.pushProvider.send({
      userId: job.data.userId,
    });

    this.logger.log(`Push notification delivered for user ${job.data.userId}`);
  }
}
