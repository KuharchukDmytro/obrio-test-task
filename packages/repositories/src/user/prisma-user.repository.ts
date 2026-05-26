import { Inject, Injectable } from '@nestjs/common';
import {
  CreateUserInput,
  UserEntity,
  UserRepository,
} from './user.repository.interface.js';
import { PrismaClient } from '@obrio-test-task/db';
import { PRISMA_CLIENT } from '../prisma/prisma.module.js';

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
}
