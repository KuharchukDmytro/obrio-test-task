export const USER_EVENTS_QUEUE = 'user_events';
export const USER_EVENTS_RETRY_QUEUE = 'user_events.retry';
export const USER_EVENTS_DEAD_QUEUE = 'user_events.dead';

export const USER_EVENTS_RETRY_DELAY_MS_DEFAULT = 5000;
export const USER_EVENTS_MAX_ATTEMPTS_DEFAULT = 5;

export const createUserEventsQueueOptions = () => ({
  durable: true,
  arguments: {
    'x-dead-letter-exchange': '',
    'x-dead-letter-routing-key': USER_EVENTS_RETRY_QUEUE,
  },
});

export const createUserEventsRetryQueueOptions = (
  retryDelayMs = USER_EVENTS_RETRY_DELAY_MS_DEFAULT,
) => ({
  durable: true,
  arguments: {
    'x-message-ttl': retryDelayMs,
    'x-dead-letter-exchange': '',
    'x-dead-letter-routing-key': USER_EVENTS_QUEUE,
  },
});

export const createUserEventsDeadQueueOptions = () => ({
  durable: true,
});
