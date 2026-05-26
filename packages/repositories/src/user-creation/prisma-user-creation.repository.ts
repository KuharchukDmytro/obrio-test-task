import { Inject, Injectable } from '@nestjs/common';
import { USER_CREATED_EVENT } from '@obrio-test-task/events';
import { randomUUID } from 'node:crypto';
import { PRISMA_CLIENT } from '../prisma/prisma.module.js';
import { isUniqueConstraintError } from '../utils/is-unique-constraint-error.js';
import {
  CreateUserInput,
  UserEntity,
} from '../user/user.repository.interface.js';
import { UserCreationRepository } from './user-creation.repository.interface.js';
import { PrismaClient } from '@obrio-test-task/db';

@Injectable()
export class PrismaUserCreationRepository implements UserCreationRepository {
  constructor(
    @Inject(PRISMA_CLIENT)
    private readonly prisma: PrismaClient,
  ) {}

  async createWithUserCreatedOutbox(
    input: CreateUserInput,
  ): Promise<UserEntity> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            username: input.username,
          },
        });
        const eventId = randomUUID();

        await tx.outboxEvent.create({
          data: {
            id: eventId,
            eventType: USER_CREATED_EVENT,
            aggregateId: user.id,
            payload: {
              eventId,
              eventType: USER_CREATED_EVENT,
              userId: user.id,
              createdAt: user.createdAt.toISOString(),
            },
          },
        });

        return user;
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const existingUser = await this.prisma.user.findUnique({
          where: { username: input.username },
        });

        if (existingUser) {
          return existingUser;
        }
      }

      throw error;
    }
  }
}
