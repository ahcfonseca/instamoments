import { SessionRepository } from './repositories/session.repository.js';
import { PasswordCredentialRepository } from './repositories/password-credential.repository.js';
import { EmailTokenRepository } from './repositories/email-token.repository.js';
import { AccountEmailService } from './services/account-email.service.js';
import { AccountMailer } from './account-mailer.js';
import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module.js';
import { SessionService } from './services/session.service.js';
import { UsersModule } from '../users/users.module.js';
import { AuthResolver } from './auth.resolver.js';
import { AuthService } from './services/auth.service.js';
import { PasswordService } from './services/password.service.js';

@Module({
  imports: [UsersModule, DatabaseModule],
  providers: [
    SessionRepository,
    PasswordCredentialRepository,
    EmailTokenRepository,
    AccountMailer,
    AccountEmailService,
    SessionService,
    PasswordService,
    AuthService,
    AuthResolver,
  ],
})
export class AuthModule {}
