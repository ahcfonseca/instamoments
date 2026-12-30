import { Injectable } from '@nestjs/common';
import { isUniqueConstraintError } from '../../../database/is-unique-constraint-error.js';
import {
  PrismaService,
  type Transaction,
} from '../../../database/prisma.service.js';
import { EmailAlreadyExistsError } from '../errors/email-already-exists.error.js';
import { UsernameAlreadyExistsError } from '../errors/username-already-exists.error.js';
import type { CreateUserInput } from '../types/create-user.input.js';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findEmailRecipient(email: string) {
    return this.prisma.db.orm.public.User.where({ email })
      .select('id', 'emailVerifiedAt')
      .first();
  }
  async markEmailVerified(tx: Transaction, id: string) {
    await tx.orm.public.User.where({ id }).updateAndCount({
      emailVerifiedAt: new Date(),
    });
  }
  async findPublicProfileByUsername(username: string): Promise<{
    id: string;
    username: string;
    displayName: string;
  } | null> {
    const profile = await this.prisma.db.orm.public.User.where({
      username: username,
    })
      .select('id', 'username', 'displayName')
      .first();

    return profile ?? null;
  }

  async findLoginByEmail(email: string): Promise<{
    id: string;
    username: string;
    passwordHash: string;
  } | null> {
    const user = await this.prisma.db.orm.public.User.where({
      email: email,
    })
      .select('id', 'username')
      .include('passwordCredential', (credential) =>
        credential.select('passwordHash'),
      )
      .first();

    if (!user?.passwordCredential) return null;

    return {
      id: user.id,
      username: user.username,
      passwordHash: user.passwordCredential.passwordHash,
    };
  }

  async createWithCredential(
    input: CreateUserInput,
  ): Promise<{ id: string; username: string }> {
    try {
      return await this.prisma.db.transaction(async (tx) => {
        const user = await tx.orm.public.User.create({
          email: input.email,
          username: input.username,
          displayName: input.displayName,
        });

        await tx.orm.public.PasswordCredential.create({
          userId: user.id,
          passwordHash: input.passwordHash,
        });

        return {
          id: user.id,
          username: user.username,
        };
      });
    } catch (error: unknown) {
      if (isUniqueConstraintError(error)) {
        switch (error.constraint) {
          case 'users_email_key':
            throw new EmailAlreadyExistsError();

          case 'users_username_key':
            throw new UsernameAlreadyExistsError();
        }
      }

      throw error;
    }
  }
}
