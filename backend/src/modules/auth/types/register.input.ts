import { Field, InputType } from '@nestjs/graphql';
import type { CreateUserDto } from '@instamoments/validation';

@InputType()
export class RegisterInput implements CreateUserDto {
  @Field(() => String)
  email!: string;

  @Field(() => String)
  username!: string;

  @Field(() => String)
  displayName!: string;

  @Field(() => String)
  password!: string;
}
