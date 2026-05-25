import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import {
  USER_CREATED_EVENT,
  UserCreatedPayload,
} from '@obrio-test-task/events';
import { NotificationService } from './notification.service';

@Controller()
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  constructor(private readonly notificationService: NotificationService) {}

  @EventPattern(USER_CREATED_EVENT)
  async handleUserCreated(
    @Payload() payload: UserCreatedPayload,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();

    try {
      this.logger.log(
        `Received ${USER_CREATED_EVENT} for user ${payload.userId}`,
      );

      await this.notificationService.scheduleNotificationDue(payload);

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
