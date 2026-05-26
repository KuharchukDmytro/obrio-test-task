import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaUserCreationRepository } from './prisma-user-creation.repository.js';
import { USER_CREATION_REPOSITORY } from './user-creation.repository.interface.js';

@Module({
  imports: [PrismaModule],
  providers: [
    {
      provide: USER_CREATION_REPOSITORY,
      useClass: PrismaUserCreationRepository,
    },
  ],
  exports: [USER_CREATION_REPOSITORY],
})
export class UserCreationRepositoryModule {}
