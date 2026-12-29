import "server-only";
import { cookies } from "next/headers";
import { getClient } from "@/lib/graphql/apollo-server";
import { MeDocument, type MeQuery } from "@/lib/graphql/generated";

type Session =
  | { status: "guest" }
  | { status: "authenticated"; user: NonNullable<MeQuery["me"]> }
  | { status: "unavailable" };

export async function getSession(): Promise<Session> {
  const token = (await cookies()).get("instamoments_session")?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return { status: "guest" };

  try {
    const { data } = await getClient().query({
      query: MeDocument,
      fetchPolicy: "no-cache",
      errorPolicy: "none",
      context: {
        headers: { cookie: `instamoments_session=${token}` },
        fetchOptions: { signal: AbortSignal.timeout(8000) },
      },
    });
    if (data?.me === null) return { status: "guest" };
    if (data?.me) return { status: "authenticated", user: data.me };
  } catch {
    // A failed lookup must not invalidate a potentially active session.
  }
  return { status: "unavailable" };
}
