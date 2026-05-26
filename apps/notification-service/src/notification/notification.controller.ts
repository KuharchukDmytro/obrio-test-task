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
import * as amqp from 'amqplib';
import { NotificationService } from './notification.service';
import { RabbitmqUserEventsService } from './rabbitmq/rabbitmq-user-events.service';
import { getUserEventsDeliveryAttempt } from './rabbitmq/user-events-retry-attempt';

@Controller()
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly rabbitmqUserEventsService: RabbitmqUserEventsService,
    @Inject(PROCESSED_EVENTS_REPOSITORY)
    private readonly processedEventsRepository: ProcessedEventsRepository,
  ) {}

  @EventPattern(USER_CREATED_EVENT)
  async handleUserCreated(
    @Payload() payload: UserCreatedPayload,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage() as amqp.ConsumeMessage;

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
        `Failed to handle ${USER_CREATED_EVENT} for user ${payload?.userId ?? 'unknown'}`,
        error,
      );

      const deliveryAttempt = getUserEventsDeliveryAttempt(originalMsg);
      const maxAttempts = this.rabbitmqUserEventsService.getMaxAttempts();

      if (deliveryAttempt < maxAttempts) {
        this.logger.warn(
          `Retrying ${USER_CREATED_EVENT}; attempt ${deliveryAttempt} of ${maxAttempts}`,
        );
        channel.nack(originalMsg, false, false);

        return;
      }

      try {
        await this.rabbitmqUserEventsService.publishToDeadQueue(originalMsg);

        this.logger.error(
          `Moved ${USER_CREATED_EVENT} to dead queue after ${deliveryAttempt} attempts`,
        );

        channel.ack(originalMsg);
      } catch (deadLetterError) {
        this.logger.error(
          `Failed to publish ${USER_CREATED_EVENT} to dead queue`,
          deadLetterError,
        );

        channel.nack(originalMsg, false, true);
      }
    }
  }
}
