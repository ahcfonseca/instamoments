import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class CurrentUser {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  username!: string;

  @Field(() => String)
  displayName!: string;

  @Field(() => String)
  email!: string;
  @Field(() => Boolean) emailVerified!: boolean;
}
