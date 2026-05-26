import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import {
  USER_EVENTS_QUEUE,
  createUserEventsQueueOptions,
} from '@obrio-test-task/events';
import { AppModule } from './app.module';
import { validateNotificationEnv } from './config/env.validation';

async function bootstrap() {
  const env = validateNotificationEnv(process.env);

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [env.RABBITMQ_URL],
        queue: USER_EVENTS_QUEUE,
        queueOptions: createUserEventsQueueOptions(),
        noAck: false,
        prefetchCount: env.RABBITMQ_USER_EVENTS_PREFETCH_COUNT,
      },
    },
  );

  await app.listen();
}

bootstrap().catch((error) => {
  console.error(error);

  process.exit(1);
});
