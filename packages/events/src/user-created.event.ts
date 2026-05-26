export const USER_CREATED_EVENT = "user.created";

export interface UserCreatedPayload {
  eventId: string;
  eventType: typeof USER_CREATED_EVENT;
  userId: string;
  createdAt: string;
}
