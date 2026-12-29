"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getClient } from "@/lib/graphql/apollo-server";
import { LogoutDocument } from "@/lib/graphql/generated";

export async function logoutAction(): Promise<string> {
  const store = await cookies();
  const token = store.get("instamoments_session")?.value;
  const failure = "We couldn't confirm sign-out. Please try again.";

  if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) {
    try {
      const { data } = await getClient().mutate({
        mutation: LogoutDocument,
        fetchPolicy: "no-cache",
        errorPolicy: "none",
        context: {
          headers: { cookie: `instamoments_session=${token}` },
          fetchOptions: { signal: AbortSignal.timeout(8000) },
        },
      });
      if (data?.logout !== true) return failure;
    } catch {
      return failure;
    }
  }

  store.delete("instamoments_session");
  redirect("/login");
}
