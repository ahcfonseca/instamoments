import { ObjectType, Field, ID, GraphQLISODateTime } from '@nestjs/graphql';

@ObjectType()
export class ActiveSession {
  @Field(() => ID) id!: string;
  @Field(() => String, { nullable: true }) browser!: string | null;
  @Field(() => String, { nullable: true }) operatingSystem!: string | null;
  @Field(() => String, { nullable: true }) deviceType!: string | null;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => Boolean) isCurrent!: boolean;
}
@ObjectType()
export class ActiveSessionConnection {
  @Field(() => [ActiveSession]) nodes!: ActiveSession[];
  @Field(() => String, { nullable: true }) endCursor!: string | null;
  @Field(() => Boolean) hasNextPage!: boolean;
}
