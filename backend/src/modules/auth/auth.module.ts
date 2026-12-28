import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { PasswordService } from './password.service.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [UsersModule],
  providers: [PasswordService, AuthService],
})
export class AuthModule {}
