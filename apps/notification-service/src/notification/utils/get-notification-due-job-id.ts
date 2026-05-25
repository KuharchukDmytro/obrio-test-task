import { NOTIFICATION_DUE_JOB_NAME } from '../constants/job.constant';

export const getNotificationDueJobId = (userId: string): string =>
  `${NOTIFICATION_DUE_JOB_NAME}.${userId}`;
