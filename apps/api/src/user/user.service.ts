import { Inject, Injectable } from '@nestjs/common';
import {
  USER_REPOSITORY,
  UserEntity,
  UserRepository,
} from '@obrio-test-task/repositories';
import { UserEventsService } from '../user-events/user-events.service';

@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
    private readonly userEvents: UserEventsService,
  ) {}

  async create(username: string): Promise<UserEntity> {
    const existingUser = await this.userRepository.findByUsername(username);

    if (existingUser) {
      return existingUser;
    }

    const user = await this.userRepository.create({
      username,
    });

    this.userEvents.emitUserCreatedAsync({
      userId: user.id,
      createdAt: user.createdAt.toISOString(),
    });

    return user;
  }
}
