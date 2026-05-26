import { ConflictException, Inject, Injectable } from '@nestjs/common';
import {
  isUniqueConstraintError,
  USER_CREATION_REPOSITORY,
  UserEntity,
  UserCreationRepository,
} from '@obrio-test-task/repositories';

@Injectable()
export class UserService {
  constructor(
    @Inject(USER_CREATION_REPOSITORY)
    private readonly userCreationRepository: UserCreationRepository,
  ) {}

  async create(username: string): Promise<UserEntity> {
    try {
      const user =
        await this.userCreationRepository.createWithUserCreatedOutbox({
          username,
        });

      return user;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException('User with this username already exists');
      }

      throw error;
    }
  }
}
