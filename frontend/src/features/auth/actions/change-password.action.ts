"use server";

import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { changePasswordSchema } from "@instamoments/validation";
import { cookies } from "next/headers";
import { getClient } from "@/lib/graphql/apollo-server";
import {
  ChangePasswordDocument,
  type ChangePasswordInput,
} from "@/lib/graphql/generated";

type ChangePasswordResult = { success: true } | { success: false; message: string };

export async function changePasswordAction(
  input: ChangePasswordInput,
): Promise<ChangePasswordResult> {
  const validation = changePasswordSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message: "Please check your password details.",
    };
  }

  const store = await cookies();
  const token = store.get("instamoments_session")?.value;

  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return {
      success: false,
      message: "Please sign in to continue.",
    };
  }

  const unavailable =
    "We couldn't confirm your password change. Please try signing in again.";

  try {
    const { data } = await getClient().mutate({
      mutation: ChangePasswordDocument,
      variables: {
        input: validation.data,
      },
      fetchPolicy: "no-cache",
      errorPolicy: "none",
      context: {
        headers: {
          cookie: `instamoments_session=${token}`,
        },
        fetchOptions: {
          signal: AbortSignal.timeout(10000),
        },
      },
    });

    if (data?.changePassword !== true) {
      return {
        success: false,
        message: unavailable,
      };
    }

    return { success: true };
  } catch (error) {
    if (CombinedGraphQLErrors.is(error)) {
      const code = error.errors[0]?.extensions?.code;

      if (code === "PASSWORD_CHANGE_FAILED") {
        return {
          success: false,
          message: "Check your current password or sign in again.",
        };
      }

      if (code === "UNAUTHENTICATED") {
        return {
          success: false,
          message: "Please sign in to continue.",
        };
      }

      if (code === "BAD_USER_INPUT") {
        return {
          success: false,
          message: "Please check your password details.",
        };
      }
    }

    return {
      success: false,
      message: unavailable,
    };
  }
}
