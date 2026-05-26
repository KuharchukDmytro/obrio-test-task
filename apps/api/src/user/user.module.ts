import { Module } from '@nestjs/common';
import { UserRepositoryModule } from '@obrio-test-task/repositories';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  controllers: [UserController],
  providers: [UserService],
  imports: [UserRepositoryModule],
})
export class UserModule {}
