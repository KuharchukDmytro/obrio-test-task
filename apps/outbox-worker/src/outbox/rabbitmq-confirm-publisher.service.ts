import { Injectable } from '@nestjs/common';
import { USER_EVENTS_QUEUE } from '@obrio-test-task/events';
import { OutboxEventEntity } from '@obrio-test-task/repositories';
import { RabbitmqConfirmChannelProvider } from './rabbitmq/rabbitmq-confirm-channel.provider';

@Injectable()
export class RabbitmqConfirmPublisherService {
  constructor(
    private readonly confirmChannelProvider: RabbitmqConfirmChannelProvider,
  ) {}

  async publish(event: OutboxEventEntity): Promise<void> {
    const channel = await this.confirmChannelProvider.getChannel();
    const packet = {
      pattern: event.eventType,
      data: event.payload,
    };
    const content = Buffer.from(JSON.stringify(packet));

    await new Promise<void>((resolve, reject) => {
      channel.publish(
        '',
        USER_EVENTS_QUEUE,
        content,
        {
          contentType: 'application/json',
          deliveryMode: 2,
          messageId: event.id,
          persistent: true,
          timestamp: Math.floor(Date.now() / 1000),
          type: event.eventType,
        },
        (error) => {
          if (error) {
            reject(error instanceof Error ? error : new Error(String(error)));
            return;
          }

          resolve();
        },
      );
    });
  }
}
