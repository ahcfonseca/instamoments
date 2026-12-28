import { Injectable } from '@nestjs/common';
import { RESERVED_USERNAMES } from './constants/reserved-usernames.js';

@Injectable()
export class UsersService {
  isUsernameReserved(username: string): boolean {
    return RESERVED_USERNAMES.has(username.toLowerCase());
  }
}
