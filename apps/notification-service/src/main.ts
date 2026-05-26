import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import {
  USER_EVENTS_QUEUE,
  createUserEventsQueueOptions,
} from '@obrio-test-task/events';
import { AppModule } from './app.module';

async function bootstrap() {
  if (!process.env.RABBITMQ_URL) {
    throw new Error('RABBITMQ_URL is not defined');
  }

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBITMQ_URL],
        queue: USER_EVENTS_QUEUE,
        queueOptions: createUserEventsQueueOptions(),
        noAck: false,
        prefetchCount: 1,
      },
    },
  );

  await app.listen();
}

bootstrap().catch((error) => {
  console.error(error);

  process.exit(1);
});
