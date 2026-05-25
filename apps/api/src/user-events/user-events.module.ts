import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { USER_EVENTS_QUEUE } from '@obrio-test-task/events';
import { USER_EVENTS_CLIENT } from './constants/user-events.constants';
import { UserEventsService } from './user-events.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: USER_EVENTS_CLIENT,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.get<string>('RABBITMQ_URL', 'amqp://localhost:5672')],
            queue: USER_EVENTS_QUEUE,
            queueOptions: {
              durable: true,
            },
          },
        }),
      },
    ]),
  ],
  providers: [UserEventsService],
  exports: [UserEventsService],
})
export class UserEventsModule {}
