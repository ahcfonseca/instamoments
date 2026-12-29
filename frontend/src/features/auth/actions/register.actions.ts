"use server";

import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { createUserSchema } from "@instamoments/validation";
import { getClient } from "@/lib/graphql/apollo-server";
import { RegisterDocument, type RegisterInput } from "@/lib/graphql/generated";

type RegisterResult =
  | {
      success: true;
      username: string;
    }
  | {
      success: false;
      message: string;
    };

export async function registerAction(input: RegisterInput): Promise<RegisterResult> {
  const validation = createUserSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message: "Please check your registration details.",
    };
  }

  try {
    const { data } = await getClient().mutate({
      mutation: RegisterDocument,
      variables: {
        input: validation.data,
      },
      fetchPolicy: "no-cache",
      errorPolicy: "none",
    });

    if (!data) {
      return {
        success: false,
        message: "Unable to create your account. Please try again.",
      };
    }

    return {
      success: true,
      username: data.register.username,
    };
  } catch (error) {
    if (CombinedGraphQLErrors.is(error)) {
      const code = error.errors[0]?.extensions?.code;

      if (code === "REGISTRATION_UNAVAILABLE") {
        return {
          success: false,
          message: "Registration is unavailable with these details.",
        };
      }

      if (code === "BAD_USER_INPUT") {
        return {
          success: false,
          message: "Please check your registration details.",
        };
      }
    }

    return {
      success: false,
      message: "Something went wrong. Please try again later.",
    };
  }
}
