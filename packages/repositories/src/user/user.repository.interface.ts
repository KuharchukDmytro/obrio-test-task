export const USER_REPOSITORY = Symbol("USER_REPOSITORY");

export type UserEntity = {
  id: string;
  username: string;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateUserInput = {
  username: string;
};

export interface UserRepository {
  findByUsername(username: string): Promise<UserEntity | null>;
  findById(id: string): Promise<UserEntity | null>;

  create(input: CreateUserInput): Promise<UserEntity>;
  createWithUserCreatedOutbox(input: CreateUserInput): Promise<UserEntity>;
}
