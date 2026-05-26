import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  USER_CREATED_EVENT,
  UserCreatedPayload,
} from '@obrio-test-task/events';
import {
  PROCESSED_EVENTS_REPOSITORY,
  ProcessedEventsRepository,
} from '@obrio-test-task/repositories';
import { NotificationService } from './notification.service';

@Injectable()
export class UserCreatedEventHandler {
  private readonly logger = new Logger(UserCreatedEventHandler.name);

  constructor(
    private readonly notificationService: NotificationService,
    @Inject(PROCESSED_EVENTS_REPOSITORY)
    private readonly processedEventsRepository: ProcessedEventsRepository,
  ) {}

  async handle(payload: UserCreatedPayload): Promise<void> {
    if (!payload.eventId) {
      throw new Error(`${USER_CREATED_EVENT} payload is missing eventId`);
    }

    this.logger.log(
      `Received ${USER_CREATED_EVENT} ${payload.eventId} for user ${payload.userId}`,
    );

    const alreadyProcessed = await this.processedEventsRepository.hasProcessed(
      payload.eventId,
    );

    if (alreadyProcessed) {
      this.logger.log(`Skipping already processed event ${payload.eventId}`);

      return;
    }

    await this.notificationService.scheduleNotificationDue(payload);
    await this.processedEventsRepository.tryMarkProcessed(
      payload.eventId,
      USER_CREATED_EVENT,
    );
  }
}
