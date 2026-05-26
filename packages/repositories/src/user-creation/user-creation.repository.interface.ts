import {
  CreateUserInput,
  UserEntity,
} from '../user/user.repository.interface.js';

export const USER_CREATION_REPOSITORY = Symbol('USER_CREATION_REPOSITORY');

export interface UserCreationRepository {
  createWithUserCreatedOutbox(input: CreateUserInput): Promise<UserEntity>;
}
