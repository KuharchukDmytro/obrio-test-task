import { Inject, Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import {
  NOTIFICATION_DUE_QUEUE,
  NotificationDueJobData,
} from '../types/notification-due';
import {
  NOTIFICATION_CHANNELS,
  NotificationChannels,
} from '../types/notification-channel';
import { USER_REPOSITORY, UserRepository } from '@obrio-test-task/repositories';

@Processor(NOTIFICATION_DUE_QUEUE)
export class NotificationDueProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationDueProcessor.name);

  constructor(
    @Inject(NOTIFICATION_CHANNELS)
    private readonly channels: NotificationChannels,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {
    super();
  }

  async process(job: Job<NotificationDueJobData>): Promise<void> {
    const { userId } = job.data;

    this.logger.log(
      `Dispatching notification channels for user ${userId} (job ${job.id})`,
    );

    try {
      const user = await this.userRepository.findById(userId);

      if (!user) {
        this.logger.error(`User ${userId} not found`);

        return;
      }
    } catch (error) {
      this.logger.error(`Failed to find user ${userId}`, error);

      throw error;
    }

    const results = await Promise.allSettled(
      this.channels.map((channel) => channel.enqueue(userId)),
    );

    const failedResults = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );

    failedResults.forEach((result) => {
      this.logger.error(
        `Failed to enqueue notification channel for user ${userId}`,
        result.reason,
      );
    });

    if (failedResults.length > 0) {
      throw new Error(
        `Failed to enqueue ${failedResults.length} notification channel(s) for user ${userId}`,
      );
    }

    this.logger.log(`Finished notification fanout for user ${userId}`);
  }
}
