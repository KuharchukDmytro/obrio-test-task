import { Inject, Injectable } from '@nestjs/common';
import {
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
    return this.userCreationRepository.createWithUserCreatedOutbox({
      username,
    });
  }
}
