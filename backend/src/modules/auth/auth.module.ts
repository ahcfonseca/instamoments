import { AccountEmailService } from './account-email.service.js';
import { AccountMailer } from './account-mailer.js';
import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module.js';
import { SessionService } from './session.service.js';
import { UsersModule } from '../users/users.module.js';
import { AuthResolver } from './auth.resolver.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';

@Module({
  imports: [UsersModule, DatabaseModule],
  providers: [
    AccountMailer,
    AccountEmailService,
    SessionService,
    PasswordService,
    AuthService,
    AuthResolver,
  ],
})
export class AuthModule {}
