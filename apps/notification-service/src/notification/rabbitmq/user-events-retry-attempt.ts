import { USER_EVENTS_QUEUE } from '@obrio-test-task/events';
import * as amqp from 'amqplib';

interface RabbitmqDeathHeader {
  count?: number | string;
  queue?: string;
}

export function getUserEventsDeliveryAttempt(
  message: amqp.ConsumeMessage,
): number {
  const xDeath = message.properties.headers?.['x-death'];

  if (!Array.isArray(xDeath)) {
    return 1;
  }

  const death = xDeath.find(
    (entry: RabbitmqDeathHeader) => entry.queue === USER_EVENTS_QUEUE,
  );
  const deathCount =
    death?.count === undefined ? 0 : Number.parseInt(String(death.count), 10);

  return (Number.isFinite(deathCount) ? deathCount : 0) + 1;
}
