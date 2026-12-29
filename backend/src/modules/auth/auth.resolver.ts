import { UseFilters } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { createUserSchema } from '@instamoments/validation';
import { graphqlValidationPipe } from '../../common/pipes/graphql-validation.pipe.js';
import { AuthService } from './auth.service.js';
import { RegistrationExceptionFilter } from './filters/registration-exception.filter.js';
import { RegisterInput } from './types/register.input.js';
import { RegisterPayload } from './types/register.payload.js';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => RegisterPayload)
  @UseFilters(RegistrationExceptionFilter)
  register(
    @Args(
      'input',
      { type: () => RegisterInput },
      graphqlValidationPipe(createUserSchema, 'Invalid registration data.'),
    )
    input: RegisterInput,
  ): Promise<RegisterPayload> {
    return this.authService.register(input);
  }
}
