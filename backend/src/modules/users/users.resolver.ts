import { Args, Query, Resolver } from '@nestjs/graphql';
import { usernameSchema } from '@instamoments/validation';
import { graphqlValidationPipe } from '../../common/pipes/graphql-validation.pipe.js';
import { PublicProfile } from './types/public-profile.type.js';
import { UsersService } from './services/users.service.js';

@Resolver(() => PublicProfile)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => PublicProfile, { nullable: true })
  publicProfile(
    @Args(
      'username',
      { type: () => String },
      graphqlValidationPipe(usernameSchema, 'Invalid username.'),
    )
    username: string,
  ): Promise<PublicProfile | null> {
    return this.usersService.findPublicProfileByUsername(username);
  }
}
