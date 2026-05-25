export interface NotificationChannel {
  enqueue(userId: string): Promise<void>;
}

export const NOTIFICATION_CHANNELS = Symbol('NOTIFICATION_CHANNELS');

export type NotificationChannels = readonly NotificationChannel[];
