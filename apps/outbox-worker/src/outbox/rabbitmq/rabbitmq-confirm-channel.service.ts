import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  USER_EVENTS_DEAD_QUEUE,
  USER_EVENTS_QUEUE,
  USER_EVENTS_RETRY_QUEUE,
  USER_EVENTS_RETRY_DELAY_MS_DEFAULT,
  createUserEventsDeadQueueOptions,
  createUserEventsQueueOptions,
  createUserEventsRetryQueueOptions,
} from '@obrio-test-task/events';
import { RabbitmqConfirmChannelProvider as BaseRabbitmqConfirmChannelProvider } from '@obrio-test-task/rabbitmq';
import type { ConfirmChannel } from 'amqplib';

@Injectable()
export class RabbitmqConfirmChannelService extends BaseRabbitmqConfirmChannelProvider {
  constructor(config: ConfigService) {
    super(config, RabbitmqConfirmChannelService.name);
  }

  protected async assertTopology(channel: ConfirmChannel): Promise<void> {
    const retryDelayMs = this.getRetryDelayMs();

    await channel.assertQueue(
      USER_EVENTS_QUEUE,
      createUserEventsQueueOptions(),
    );
    await channel.assertQueue(
      USER_EVENTS_RETRY_QUEUE,
      createUserEventsRetryQueueOptions(retryDelayMs),
    );
    await channel.assertQueue(
      USER_EVENTS_DEAD_QUEUE,
      createUserEventsDeadQueueOptions(),
    );
  }

  protected getConnectedLogMessage(): string {
    return `RabbitMQ confirm channel connected to ${USER_EVENTS_QUEUE}`;
  }

  private getRetryDelayMs(): number {
    const configuredRetryDelayMs: unknown = this.config.get(
      'RABBITMQ_USER_EVENTS_RETRY_DELAY_MS',
    );
    const retryDelayMs = Number.parseInt(
      typeof configuredRetryDelayMs === 'string'
        ? configuredRetryDelayMs
        : typeof configuredRetryDelayMs === 'number'
          ? String(configuredRetryDelayMs)
          : String(USER_EVENTS_RETRY_DELAY_MS_DEFAULT),
      10,
    );

    return Number.isFinite(retryDelayMs) && retryDelayMs > 0
      ? retryDelayMs
      : USER_EVENTS_RETRY_DELAY_MS_DEFAULT;
  }
}
