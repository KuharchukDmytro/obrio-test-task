import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  USER_EVENTS_DEAD_QUEUE,
  USER_EVENTS_MAX_ATTEMPTS_DEFAULT,
  USER_EVENTS_QUEUE,
  USER_EVENTS_RETRY_DELAY_MS_DEFAULT,
  USER_EVENTS_RETRY_QUEUE,
  createUserEventsDeadQueueOptions,
  createUserEventsQueueOptions,
  createUserEventsRetryQueueOptions,
} from '@obrio-test-task/events';
import { RabbitmqConfirmChannelProvider } from '@obrio-test-task/rabbitmq';
import type { ConfirmChannel, ConsumeMessage } from 'amqplib';

@Injectable()
export class RabbitmqUserEventsService extends RabbitmqConfirmChannelProvider {
  constructor(config: ConfigService) {
    super(config, RabbitmqUserEventsService.name);
  }

  getMaxAttempts(): number {
    const maxAttempts = Number.parseInt(
      (this.config.get<string>('RABBITMQ_USER_EVENTS_MAX_ATTEMPTS') ??
        String(USER_EVENTS_MAX_ATTEMPTS_DEFAULT)) as string,
      10,
    );

    return Number.isFinite(maxAttempts) && maxAttempts > 0
      ? maxAttempts
      : USER_EVENTS_MAX_ATTEMPTS_DEFAULT;
  }

  async publishToDeadQueue(message: ConsumeMessage): Promise<void> {
    const channel = await this.getChannel();

    await new Promise<void>((resolve, reject) => {
      channel.publish(
        '',
        USER_EVENTS_DEAD_QUEUE,
        message.content,
        {
          ...message.properties,
          persistent: true,
        },
        (error) => {
          if (error) {
            reject(error as Error);
            return;
          }

          resolve();
        },
      );
    });
  }

  protected async assertTopology(channel: ConfirmChannel): Promise<void> {
    await channel.assertQueue(
      USER_EVENTS_QUEUE,
      createUserEventsQueueOptions(),
    );
    await channel.assertQueue(
      USER_EVENTS_RETRY_QUEUE,
      createUserEventsRetryQueueOptions(this.getRetryDelayMs()),
    );
    await channel.assertQueue(
      USER_EVENTS_DEAD_QUEUE,
      createUserEventsDeadQueueOptions(),
    );
  }

  protected getConnectedLogMessage(): string {
    return 'RabbitMQ user-events topology asserted';
  }

  private getRetryDelayMs(): number {
    const retryDelayMs = Number.parseInt(
      (this.config.get<string>('RABBITMQ_USER_EVENTS_RETRY_DELAY_MS') ??
        String(USER_EVENTS_RETRY_DELAY_MS_DEFAULT)) as string,
      10,
    );

    return Number.isFinite(retryDelayMs) && retryDelayMs > 0
      ? retryDelayMs
      : USER_EVENTS_RETRY_DELAY_MS_DEFAULT;
  }
}
