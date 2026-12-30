import { AccountEmailService } from './services/account-email.service.js';
import { UnauthorizedException, UseFilters } from '@nestjs/common';
import { parseDeviceInfo } from './types/device-info.js';
import { ActiveSessionConnection } from './types/active-session.js';
import { GraphqlInputError } from '../../common/pipes/graphql-validation.pipe.js';
import { z } from 'zod';
import {
  Args,
  Context,
  Mutation,
  Query,
  Resolver,
  Int,
  ID,
} from '@nestjs/graphql';
import type { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../config/env.schema.js';
import { LoginExceptionFilter } from './filters/login-exception.filter.js';
import { LoginInput } from './types/login.input.js';
import { LoginPayload } from './types/login.payload.js';
import {
  emailSchema,
  passwordSchema,
  changePasswordSchema,
  createUserSchema,
  loginSchema,
} from '@instamoments/validation';
import { graphqlValidationPipe } from '../../common/pipes/graphql-validation.pipe.js';
import { SessionService } from './services/session.service.js';
import { CurrentUser } from './types/current-user.js';
import { AuthService } from './services/auth.service.js';
import { RegistrationExceptionFilter } from './filters/registration-exception.filter.js';
import { RegisterInput } from './types/register.input.js';
import { RegisterPayload } from './types/register.payload.js';
import { ChangePasswordInput } from './types/change-password.input.js';
import { ChangePasswordExceptionFilter } from './filters/change-password-exception.filter.js';

@Resolver()
export class AuthResolver {
  constructor(
    private readonly emails: AccountEmailService,
    private readonly authService: AuthService,
    private readonly sessions: SessionService,
    private readonly config: ConfigService<Environment>,
  ) {}

  private readSessionToken(request: Request) {
    const entries = request.headers.cookie
      ?.split(';')
      .map((entry) => entry.trim())
      .filter((entry) => entry.startsWith('instamoments_session='));
    if (entries?.length !== 1) return null;
    const token = entries[0]?.slice('instamoments_session='.length);
    return token;
  }

  private requireToken(request: Request) {
    const token = this.readSessionToken(request);
    if (!token) throw new UnauthorizedException();
    return token;
  }

  @Query(() => ActiveSessionConnection)
  activeSessions(
    @Context('req') request: Request,
    @Args('first', { type: () => Int }) first: number,
    @Args('after', { type: () => String, nullable: true })
    after?: string | null,
  ) {
    const token = this.requireToken(request);
    if (
      first < 1 ||
      first > 50 ||
      (after != null && !z.uuidv7().safeParse(after).success)
    )
      throw new GraphqlInputError('Invalid session page.');
    return this.sessions.listActive(token, first, after ?? null);
  }

  @Mutation(() => Boolean)
  revokeSession(
    @Context('req') request: Request,
    @Args('sessionId', { type: () => ID }) sessionId: string,
  ) {
    const token = this.requireToken(request);
    if (!z.uuidv7().safeParse(sessionId).success)
      throw new GraphqlInputError('Invalid session ID.');
    return this.sessions.revokeOtherSessions(token, sessionId.toLowerCase());
  }
  @Mutation(() => Boolean)
  revokeOtherSessions(@Context('req') request: Request) {
    return this.sessions.revokeOtherSessions(this.requireToken(request));
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      secure: this.config.get('NODE_ENV', { infer: true }) === 'production',
      sameSite: 'lax' as const,
      path: '/',
    };
  }

  @Mutation(() => Boolean)
  async resendVerificationEmail(@Context('req') request: Request) {
    const user = await this.me(request);
    return user ? this.emails.issue(user.email, 'verify-email') : false;
  }
  @Mutation(() => Boolean)
  requestPasswordReset(
    @Args(
      'email',
      { type: () => String },
      graphqlValidationPipe(emailSchema, 'Invalid email.'),
    )
    email: string,
  ) {
    return this.emails.requestReset(email);
  }
  @Mutation(() => Boolean)
  verifyEmail(@Args('token', { type: () => String }) token: string) {
    return this.emails.redeem(token);
  }
  @Mutation(() => Boolean)
  resetPassword(
    @Args('token', { type: () => String }) token: string,
    @Args(
      'password',
      { type: () => String },
      graphqlValidationPipe(passwordSchema, 'Invalid password.'),
    )
    password: string,
  ) {
    return this.emails.redeem(token, password);
  }
  @Query(() => CurrentUser, { nullable: true })
  async me(@Context('req') request: Request): Promise<CurrentUser | null> {
    const token = this.readSessionToken(request);
    return token ? this.sessions.findCurrentUser(token) : null;
  }

  @Mutation(() => Boolean)
  async logout(@Context('req') request: Request): Promise<boolean> {
    const response = request.res;
    if (!response) throw new Error('Missing HTTP response.');
    const token = this.readSessionToken(request);
    if (token) await this.sessions.revoke(token);
    response.clearCookie('instamoments_session', this.cookieOptions());
    return true;
  }

  @Mutation(() => LoginPayload)
  @UseFilters(LoginExceptionFilter)
  async login(
    @Args(
      'input',
      { type: () => LoginInput },
      graphqlValidationPipe(loginSchema, 'Invalid login data.'),
    )
    input: LoginInput,
    @Context('req') request: Request,
  ): Promise<LoginPayload> {
    const response = request.res;
    if (!response) throw new Error('Missing HTTP response.');
    const { user, session } = await this.authService.login(
      input,
      parseDeviceInfo(
        request.get('x-device-browser'),
        request.get('x-device-os'),
        request.get('x-device-type'),
      ),
    );
    response.cookie('instamoments_session', session.token, {
      ...this.cookieOptions(),
      expires: session.expiresAt,
    });
    return user;
  }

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

  @Mutation(() => Boolean)
  @UseFilters(ChangePasswordExceptionFilter)
  async changePassword(
    @Args(
      'input',
      { type: () => ChangePasswordInput },
      graphqlValidationPipe(changePasswordSchema, 'Invalid password data.'),
    )
    input: ChangePasswordInput,
    @Context('req') request: Request,
  ): Promise<boolean> {
    const token = this.readSessionToken(request);

    if (!token) {
      throw new UnauthorizedException();
    }

    return this.authService.changePassword(token, input);
  }
}
