import { UsersRepository } from './repositories/users.repository.js';
import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module.js';
import { UsersResolver } from './users.resolver.js';
import { UsersService } from './services/users.service.js';

@Module({
  imports: [DatabaseModule],
  providers: [UsersRepository, UsersService, UsersResolver],
  exports: [UsersService],
})
export class UsersModule {}
