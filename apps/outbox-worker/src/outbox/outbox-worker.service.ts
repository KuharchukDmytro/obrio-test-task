import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import {
  OUTBOX_REPOSITORY,
  OutboxEventEntity,
  OutboxRepository,
} from "@obrio-test-task/repositories";
import { OutboxWorkerConfig } from "./config/outbox-worker.config";
import { PostgresListenerService } from "./postgres-listener.service";
import { OUTBOX_WORKER_CONFIG_TOKEN } from "./providers/tokens";
import { RabbitmqConfirmPublisherService } from "./rabbitmq-confirm-publisher.service";

@Injectable()
export class OutboxWorkerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxWorkerService.name);
  private pollTimer: NodeJS.Timeout | null = null;
  private processing = false;
  private processAgain = false;

  constructor(
    @Inject(OUTBOX_REPOSITORY)
    private readonly outboxRepository: OutboxRepository,
    private readonly listener: PostgresListenerService,
    private readonly publisher: RabbitmqConfirmPublisherService,
    @Inject(OUTBOX_WORKER_CONFIG_TOKEN)
    private readonly workerConfig: OutboxWorkerConfig,
  ) {}

  async onModuleInit(): Promise<void> {
    this.listener.onOutboxEvent(() => this.wake());

    this.pollTimer = setInterval(
      () => this.wake(),
      this.workerConfig.pollIntervalMs,
    );

    this.logger.log(
      `Outbox worker started (batch=${this.workerConfig.batchSize}, poll=${this.workerConfig.pollIntervalMs}ms)`,
    );

    this.wake();
  }

  onModuleDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private wake(): void {
    void this.processAvailableEvents().catch((error: unknown) => {
      this.logger.error("Outbox processing cycle failed", error);
    });
  }

  private async processAvailableEvents(): Promise<void> {
    if (this.processing) {
      this.processAgain = true;

      return;
    }

    this.processing = true;

    try {
      do {
        this.processAgain = false;

        await this.outboxRepository.releaseStaleProcessing(
          this.workerConfig.lockTimeoutMs,
        );

        const events = await this.outboxRepository.claimPendingBatch(
          this.workerConfig.batchSize,
        );

        if (events.length === 0) {
          continue;
        }

        const results = await Promise.allSettled(
          events.map((event) => this.processEvent(event)),
        );

        results.forEach((result, index) => {
          if (result.status === 'rejected') {
            this.logger.error(
              `Unexpected failure while processing outbox event ${events[index].id}`,
              result.reason,
            );
          }
        });

        if (events.length === this.workerConfig.batchSize) {
          this.processAgain = true;
        }
      } while (this.processAgain);
    } finally {
      this.processing = false;
    }
  }

  private async processEvent(event: OutboxEventEntity): Promise<void> {
    try {
      await this.publisher.publish(event);
      await this.outboxRepository.markPublished(event.id);
    } catch (error) {
      const nextRetryCount = event.retryCount + 1;

      this.logger.error(
        `Failed to publish or finalize outbox event ${event.id} (attempt ${nextRetryCount})`,
        error,
      );

      if (nextRetryCount >= this.workerConfig.maxRetries) {
        await this.outboxRepository.markFailed(event.id);

        return;
      }

      await this.outboxRepository.markRetryableFailure(
        event.id,
        this.calculateNextRetryAt(event.retryCount),
      );
    }
  }

  private calculateNextRetryAt(retryCount: number): Date {
    const exponentialDelay = Math.min(
      this.workerConfig.maxRetryDelayMs,
      this.workerConfig.baseRetryDelayMs * 2 ** retryCount,
    );

    const jitter = Math.floor(
      Math.random() * this.workerConfig.baseRetryDelayMs,
    );

    return new Date(Date.now() + exponentialDelay + jitter);
  }
}
