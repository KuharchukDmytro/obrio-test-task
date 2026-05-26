import { Inject, Injectable } from '@nestjs/common';
import { createPrismaClient } from '@obrio-test-task/db';
import { USER_CREATED_EVENT } from '@obrio-test-task/events';
import { randomUUID } from 'node:crypto';
import { PRISMA_CLIENT } from '../prisma/prisma.module.js';
import {
  CreateUserInput,
  UserEntity,
  UserRepository,
} from './user.repository.interface.js';

type PrismaClient = ReturnType<typeof createPrismaClient>;

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(
    @Inject(PRISMA_CLIENT)
    private readonly prisma: PrismaClient,
  ) {}

  async findByUsername(username: string): Promise<UserEntity | null> {
    return this.prisma.user.findUnique({
      where: { username },
    });
  }

  async findById(id: string): Promise<UserEntity | null> {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async create(input: CreateUserInput): Promise<UserEntity> {
    return this.prisma.user.create({
      data: {
        username: input.username,
      },
    });
  }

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
        const existingUser = await this.findByUsername(input.username);

        if (existingUser) {
          return existingUser;
        }
      }

      throw error;
    }
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}
