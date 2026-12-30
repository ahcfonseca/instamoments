"use server";
import { cookies } from "next/headers";
import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { getClient } from "@/lib/graphql/apollo-server";
import {
  ActiveSessionsDocument,
  RevokeSessionDocument,
  RevokeOtherSessionsDocument,
} from "@/lib/graphql/generated";

async function options() {
  const token = (await cookies()).get("instamoments_session")?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  return {
    fetchPolicy: "no-cache",
    errorPolicy: "none",
    context: {
      headers: { cookie: "instamoments_session=" + token },
      fetchOptions: { signal: AbortSignal.timeout(10000) },
    },
  } as const;
}
function failure(error: unknown) {
  return CombinedGraphQLErrors.is(error) &&
    error.errors.some((item) => item.extensions?.code === "UNAUTHENTICATED")
    ? ("guest" as const)
    : ("unavailable" as const);
}

export async function loadSessions(after: string | null = null) {
  const config = await options();
  if (!config) return { status: "guest" } as const;
  try {
    const { data } = await getClient().query({
      ...config,
      query: ActiveSessionsDocument,
      variables: { first: 5, after },
    });
    if (!data?.activeSessions) return { status: "unavailable" } as const;
    return { status: "ready", page: data.activeSessions } as const;
  } catch (error) {
    return { status: failure(error) };
  }
}

export async function revokeSessions(
  target: { kind: "one"; id: string } | { kind: "others" },
) {
  const config = await options();
  if (!config) return "guest";
  try {
    if (target.kind === "one") {
      const { data } = await getClient().mutate({
        ...config,
        mutation: RevokeSessionDocument,
        variables: { sessionId: target.id },
      });
      return data?.revokeSession ? "done" : "missing";
    }
    if (target.kind !== "others") return "unavailable";
    const { data } = await getClient().mutate({
      ...config,
      mutation: RevokeOtherSessionsDocument,
    });
    return data?.revokeOtherSessions ? "done" : "unavailable";
  } catch (error) {
    return failure(error);
  }
}
