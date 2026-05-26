import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import {
  USER_CREATED_EVENT,
  UserCreatedPayload,
} from '@obrio-test-task/events';
import * as amqp from 'amqplib';
import { RabbitmqUserEventsDeliveryService } from './rabbitmq/rabbitmq-user-events-delivery.service';
import { UserCreatedEventHandler } from './user-created-event.handler';

@Controller()
export class NotificationController {
  constructor(
    private readonly userCreatedEventHandler: UserCreatedEventHandler,
    private readonly deliveryService: RabbitmqUserEventsDeliveryService,
  ) {}

  @EventPattern(USER_CREATED_EVENT)
  async handleUserCreated(
    @Payload() payload: UserCreatedPayload,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const channel = context.getChannelRef() as amqp.Channel;
    const message = context.getMessage() as amqp.ConsumeMessage;

    try {
      await this.userCreatedEventHandler.handle(payload);

      channel.ack(message);
    } catch (error) {
      await this.deliveryService.handleFailure({
        message,
        channel,
        userId: payload?.userId,
        error,
      });
    }
  }
}
