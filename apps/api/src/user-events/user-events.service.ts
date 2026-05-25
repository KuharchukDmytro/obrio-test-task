import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  USER_CREATED_EVENT,
  UserCreatedPayload,
} from '@obrio-test-task/events';
import { firstValueFrom } from 'rxjs';
import { USER_EVENTS_CLIENT } from './constants/user-events.constants';

@Injectable()
export class UserEventsService implements OnModuleInit {
  private readonly logger = new Logger(UserEventsService.name);

  constructor(
    @Inject(USER_EVENTS_CLIENT) private readonly client: ClientProxy,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.client.connect();
  }

  async emitUserCreated(payload: UserCreatedPayload): Promise<void> {
    await firstValueFrom(this.client.emit(USER_CREATED_EVENT, payload));

    this.logger.log(`Emitted ${USER_CREATED_EVENT} for user ${payload.userId}`);
  }

  emitUserCreatedAsync(payload: UserCreatedPayload): void {
    void this.emitUserCreated(payload).catch((error: unknown) => {
      this.logger.error(
        `Failed to emit ${USER_CREATED_EVENT} for user ${payload.userId}`,
        error,
      );
    });
  }
}
