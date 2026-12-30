"use server";

import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { loginSchema } from "@instamoments/validation";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/graphql/apollo-server";
import { LoginDocument, type LoginInput } from "@/lib/graphql/generated";
import { getDeviceInfo } from "../utils/get-device-info";

const unavailable = "We couldn't sign you in right now. Please try again.";

export async function loginAction(input: LoginInput): Promise<string> {
  const validation = loginSchema.safeParse(input);

  if (!validation.success) return "Check your email and password.";

  try {
    const device = await getDeviceInfo();

    const deviceHeaders: Record<string, string> = {};
    if (device.deviceType) deviceHeaders["x-device-type"] = device.deviceType;

    if (device.browser && /^[\x20-\x7E]{1,80}$/.test(device.browser)) {
      deviceHeaders["x-device-browser"] = device.browser;
    }

    if (device.operatingSystem && /^[\x20-\x7E]{1,80}$/.test(device.operatingSystem)) {
      deviceHeaders["x-device-os"] = device.operatingSystem;
    }

    let sessionCookie: string | undefined;

    const client = createServerClient(async (url, options) => {
      const response = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(10000),
      });

      sessionCookie = response.headers
        .getSetCookie()
        .find((value) => value.startsWith("instamoments_session="));

      return response;
    });

    const { data } = await client.mutate({
      mutation: LoginDocument,
      variables: { input: validation.data },
      fetchPolicy: "no-cache",
      errorPolicy: "none",
      context: {
        headers: deviceHeaders,
      },
    });

    const token = sessionCookie?.match(/^instamoments_session=([A-Za-z0-9_-]{43});/)?.[1];

    const expires = Date.parse(sessionCookie?.match(/;\s*Expires=([^;]+)/i)?.[1] ?? "");

    if (!data?.login || !token || !Number.isFinite(expires) || expires <= Date.now()) {
      return unavailable;
    }

    (await cookies()).set("instamoments_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: new Date(expires),
    });
  } catch (error) {
    if (
      CombinedGraphQLErrors.is(error) &&
      error.errors.some((item) => item.extensions?.code === "INVALID_CREDENTIALS")
    ) {
      return "Invalid email or password.";
    }

    return unavailable;
  }

  redirect("/");
}
