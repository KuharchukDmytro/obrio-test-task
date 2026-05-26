import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'pg';

const OUTBOX_CHANNEL = 'outbox_events';

@Injectable()
export class PostgresListenerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PostgresListenerService.name);
  private readonly callbacks = new Set<() => void>();
  private client: Client | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    const connectionString = this.config.get<string>('DIRECT_DATABASE_URL');

    if (!connectionString) {
      throw new Error('DIRECT_DATABASE_URL is not defined');
    }

    this.client = new Client({ connectionString });

    this.client.on('notification', (message) => {
      if (message.channel !== OUTBOX_CHANNEL) {
        return;
      }

      for (const callback of this.callbacks) {
        callback();
      }
    });

    this.client.on('error', (error) => {
      this.logger.error('Postgres LISTEN connection failed', error);
    });

    await this.client.connect();
    await this.client.query(`LISTEN ${OUTBOX_CHANNEL}`);

    this.logger.log(`Listening for ${OUTBOX_CHANNEL} notifications`);
  }

  onOutboxEvent(callback: () => void): void {
    this.callbacks.add(callback);
  }

  async onModuleDestroy(): Promise<void> {
    this.callbacks.clear();

    if (this.client) {
      await this.client.end();

      this.client = null;
    }
  }
}
