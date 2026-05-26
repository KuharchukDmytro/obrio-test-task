import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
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
import * as amqp from 'amqplib';

@Injectable()
export class RabbitmqConfirmChannelProvider
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(RabbitmqConfirmChannelProvider.name);
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.ConfirmChannel | null = null;
  private connectionPromise: Promise<void> | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async getChannel(): Promise<amqp.ConfirmChannel> {
    if (!this.channel) {
      await this.connect();
    }

    if (!this.channel) {
      throw new Error('RabbitMQ confirm channel is not available');
    }

    return this.channel;
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();

    this.channel = null;
    this.connection = null;
  }

  private async connect(): Promise<void> {
    if (this.channel) {
      return;
    }

    if (this.connectionPromise) {
      await this.connectionPromise;

      return;
    }

    this.connectionPromise = this.createConnection();

    try {
      await this.connectionPromise;
    } finally {
      this.connectionPromise = null;
    }
  }

  private async createConnection(): Promise<void> {
    const url = this.config.get<string>('RABBITMQ_URL');

    if (!url) {
      throw new Error('RABBITMQ_URL is not defined');
    }

    const connection = await amqp.connect(url);
    connection.on('error', (error) => {
      this.logger.error('RabbitMQ connection failed', error);
      this.clearConnection(connection);
    });
    connection.on('close', () => {
      this.logger.warn('RabbitMQ connection closed');
      this.clearConnection(connection);
    });

    try {
      const channel = await connection.createConfirmChannel();
      channel.on('error', (error) => {
        this.logger.error('RabbitMQ confirm channel failed', error);
        this.clearChannel(channel);
      });
      channel.on('close', () => {
        this.logger.warn('RabbitMQ confirm channel closed');
        this.clearChannel(channel);
      });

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

      this.connection = connection;
      this.channel = channel;
    } catch (error) {
      await connection.close().catch(() => undefined);

      throw error;
    }

    this.logger.log(
      `RabbitMQ confirm channel connected to ${USER_EVENTS_QUEUE}`,
    );
  }

  private clearConnection(connection: amqp.ChannelModel): void {
    if (this.connection !== connection) {
      return;
    }

    this.channel = null;
    this.connection = null;
  }

  private clearChannel(channel: amqp.ConfirmChannel): void {
    if (this.channel !== channel) {
      return;
    }

    this.channel = null;
  }

  private getRetryDelayMs(): number {
    const retryDelayMs = Number.parseInt(
      this.config.get<string>('RABBITMQ_USER_EVENTS_RETRY_DELAY_MS') ??
        String(USER_EVENTS_RETRY_DELAY_MS_DEFAULT),
      10,
    );

    return Number.isFinite(retryDelayMs) && retryDelayMs > 0
      ? retryDelayMs
      : USER_EVENTS_RETRY_DELAY_MS_DEFAULT;
  }
}
