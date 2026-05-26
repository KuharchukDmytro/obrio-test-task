import { Controller, Inject, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import {
  USER_CREATED_EVENT,
  UserCreatedPayload,
} from '@obrio-test-task/events';
import {
  PROCESSED_EVENTS_REPOSITORY,
  ProcessedEventsRepository,
} from '@obrio-test-task/repositories';
import { NotificationService } from './notification.service';

@Controller()
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  constructor(
    private readonly notificationService: NotificationService,
    @Inject(PROCESSED_EVENTS_REPOSITORY)
    private readonly processedEventsRepository: ProcessedEventsRepository,
  ) {}

  @EventPattern(USER_CREATED_EVENT)
  async handleUserCreated(
    @Payload() payload: UserCreatedPayload,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();

    try {
      if (!payload.eventId) {
        throw new Error(`${USER_CREATED_EVENT} payload is missing eventId`);
      }

      this.logger.log(
        `Received ${USER_CREATED_EVENT} ${payload.eventId} for user ${payload.userId}`,
      );

      const alreadyProcessed =
        await this.processedEventsRepository.hasProcessed(payload.eventId);

      if (alreadyProcessed) {
        this.logger.log(`Skipping already processed event ${payload.eventId}`);
        channel.ack(originalMsg);

        return;
      }

      await this.notificationService.scheduleNotificationDue(payload);
      await this.processedEventsRepository.tryMarkProcessed(
        payload.eventId,
        USER_CREATED_EVENT,
      );

      channel.ack(originalMsg);
    } catch (error) {
      this.logger.error(
        `Failed to handle ${USER_CREATED_EVENT} for user ${payload.userId}`,
        error,
      );

      channel.nack(originalMsg, false, false);
    }
  }
}
