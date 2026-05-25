export const USER_CREATED_EVENT = "user.created";

export interface UserCreatedPayload {
  userId: string;
  createdAt: string;
}
