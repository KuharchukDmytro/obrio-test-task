import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import type { ChannelModel, ConfirmChannel } from 'amqplib';

export abstract class RabbitmqConfirmChannelProvider
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger: Logger;
  private readonly reconnectDelayMs = 5_000;
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;
  private connectionPromise: Promise<void> | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private shuttingDown = false;

  protected constructor(
    protected readonly config: ConfigService,
    loggerContext: string,
  ) {
    this.logger = new Logger(loggerContext);
  }

  async onModuleInit(): Promise<void> {
    void this.connect().catch((error: unknown) => {
      this.logger.error('Initial RabbitMQ connection failed', error);
    });
  }

  async getChannel(): Promise<ConfirmChannel> {
    if (!this.channel) {
      await this.connect();
    }

    if (!this.channel) {
      throw new Error('RabbitMQ confirm channel is not available');
    }

    return this.channel;
  }

  async onModuleDestroy(): Promise<void> {
    this.shuttingDown = true;
    this.clearReconnectTimer();

    await this.channel?.close();
    await this.connection?.close();

    this.channel = undefined;
    this.connection = undefined;
  }

  protected abstract assertTopology(channel: ConfirmChannel): Promise<void>;

  protected getConnectedLogMessage(): string {
    return 'RabbitMQ confirm channel connected';
  }

  private async connect(): Promise<void> {
    if (this.channel) {
      return;
    }

    this.clearReconnectTimer();

    if (this.connectionPromise) {
      await this.connectionPromise;

      return;
    }

    this.connectionPromise = this.createConnection();

    try {
      await this.connectionPromise;
    } catch (error) {
      this.scheduleReconnect(error);
      throw error;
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
      this.handleConnectionLoss(connection, error);
    });
    connection.on('close', () => {
      this.logger.warn('RabbitMQ connection closed');
      this.handleConnectionLoss(connection);
    });

    try {
      const channel = await connection.createConfirmChannel();
      channel.on('error', (error) => {
        this.logger.error('RabbitMQ confirm channel failed', error);
        this.handleChannelLoss(channel, error);
      });
      channel.on('close', () => {
        this.logger.warn('RabbitMQ confirm channel closed');
        this.handleChannelLoss(channel);
      });

      await this.assertTopology(channel);

      this.connection = connection;
      this.channel = channel;
    } catch (error) {
      await connection.close().catch(() => undefined);

      throw error;
    }

    this.logger.log(this.getConnectedLogMessage());
  }

  private handleConnectionLoss(
    connection: ChannelModel,
    error?: unknown,
  ): void {
    if (this.connection !== connection) {
      return;
    }

    this.channel = undefined;
    this.connection = undefined;
    this.scheduleReconnect(error);
  }

  private handleChannelLoss(channel: ConfirmChannel, error?: unknown): void {
    if (this.channel !== channel) {
      return;
    }

    this.channel = undefined;
    this.scheduleReconnect(error);
  }

  private scheduleReconnect(error?: unknown): void {
    if (this.shuttingDown || this.reconnectTimer) {
      return;
    }

    if (error) {
      this.logger.warn(
        `Retrying RabbitMQ connection in ${this.reconnectDelayMs}ms`,
        error,
      );
    }

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;

      void this.connect().catch((reconnectError: unknown) => {
        this.logger.error('RabbitMQ reconnect attempt failed', reconnectError);
      });
    }, this.reconnectDelayMs);

    this.reconnectTimer.unref?.();
  }

  private clearReconnectTimer(): void {
    if (!this.reconnectTimer) {
      return;
    }

    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }
}
