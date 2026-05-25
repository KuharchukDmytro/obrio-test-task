import { Module } from '@nestjs/common';
import { UserRepositoryModule } from '@obrio-test-task/repositories';
import { UserEventsModule } from '../user-events/user-events.module';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  controllers: [UserController],
  providers: [UserService],
  imports: [UserRepositoryModule, UserEventsModule],
})
export class UserModule {}
