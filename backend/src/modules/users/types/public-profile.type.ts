import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PublicProfile {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  username!: string;

  @Field(() => String)
  displayName!: string;
}
