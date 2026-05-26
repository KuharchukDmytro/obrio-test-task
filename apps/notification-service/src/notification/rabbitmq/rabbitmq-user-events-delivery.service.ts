import { Injectable, Logger } from '@nestjs/common';
import { USER_CREATED_EVENT } from '@obrio-test-task/events';
import * as amqp from 'amqplib';
import { RabbitmqUserEventsService } from './rabbitmq-user-events.service';
import { getUserEventsDeliveryAttempt } from './user-events-retry-attempt';

interface HandleFailureInput {
  message: amqp.ConsumeMessage;
  channel: amqp.Channel;
  userId?: string;
  error: unknown;
}

@Injectable()
export class RabbitmqUserEventsDeliveryService {
  private readonly logger = new Logger(RabbitmqUserEventsDeliveryService.name);

  constructor(
    private readonly rabbitmqUserEventsService: RabbitmqUserEventsService,
  ) {}

  async handleFailure({
    message,
    channel,
    userId,
    error,
  }: HandleFailureInput): Promise<void> {
    this.logger.error(
      `Failed to handle ${USER_CREATED_EVENT} for user ${userId ?? 'unknown'}`,
      error,
    );

    const deliveryAttempt = getUserEventsDeliveryAttempt(message);
    const maxAttempts = this.rabbitmqUserEventsService.getMaxAttempts();

    if (deliveryAttempt < maxAttempts) {
      this.logger.warn(
        `Retrying ${USER_CREATED_EVENT}; attempt ${deliveryAttempt} of ${maxAttempts}`,
      );
      channel.nack(message, false, false);

      return;
    }

    try {
      await this.rabbitmqUserEventsService.publishToDeadQueue(message);

      this.logger.error(
        `Moved ${USER_CREATED_EVENT} to dead queue after ${deliveryAttempt} attempts`,
      );

      channel.ack(message);
    } catch (deadLetterError) {
      this.logger.error(
        `Failed to publish ${USER_CREATED_EVENT} to dead queue`,
        deadLetterError,
      );

      channel.nack(message, false, true);
    }
  }
}
