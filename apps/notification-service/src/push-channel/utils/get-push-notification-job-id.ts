import { SEND_PUSH_NOTIFICATION_JOB } from '../constants/job.constant';

export const getPushNotificationJobId = (userId: string): string =>
  `${SEND_PUSH_NOTIFICATION_JOB}.notification-due.${userId}`;
