import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class LoginPayload {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  username!: string;
}
