import { Inject, Injectable } from '@nestjs/common';
import {
  USER_REPOSITORY,
  UserEntity,
  UserRepository,
} from '@obrio-test-task/repositories';

@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {}

  async create(username: string): Promise<UserEntity> {
    return this.userRepository.createWithUserCreatedOutbox({
      username,
    });
  }
}
