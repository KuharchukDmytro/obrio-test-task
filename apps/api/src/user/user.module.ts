import { Module } from '@nestjs/common';
import { UserCreationRepositoryModule } from '@obrio-test-task/repositories';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  controllers: [UserController],
  providers: [UserService],
  imports: [UserCreationRepositoryModule],
})
export class UserModule {}
