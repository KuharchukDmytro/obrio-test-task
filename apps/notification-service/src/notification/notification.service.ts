import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { UserCreatedPayload } from '@obrio-test-task/events';
import {
  NOTIFICATION_DUE_QUEUE,
  NotificationDueJobData,
} from '../types/notification-due';
import { getNotificationDueJobId } from './utils/get-notification-due-job-id';
import {
  NOTIFICATION_DUE_DELAY_TOKEN,
  NOTIFICATION_DUE_JOB_NAME_TOKEN,
} from './providers/tokens';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectQueue(NOTIFICATION_DUE_QUEUE)
    private readonly queue: Queue<NotificationDueJobData>,
    @Inject(NOTIFICATION_DUE_DELAY_TOKEN) private readonly delay: number,
    @Inject(NOTIFICATION_DUE_JOB_NAME_TOKEN) private readonly jobName: string,
  ) {}

  async scheduleNotificationDue(payload: UserCreatedPayload): Promise<void> {
    const createdAt = new Date(payload.createdAt);
    const notificationDueAt = new Date(createdAt.getTime() + this.delay);
    const delayMs = Math.max(0, notificationDueAt.getTime() - Date.now());

    await this.queue.add(
      this.jobName,
      {
        userId: payload.userId,
      },
      {
        delay: delayMs,
        jobId: getNotificationDueJobId(payload.userId),
        attempts: 3,
        backoff: { type: 'fixed', delay: 1_000 },
      },
    );

    this.logger.log(
      `Scheduled user creation dispatch for user ${payload.userId} at ${notificationDueAt.toISOString()}`,
    );
  }
}
