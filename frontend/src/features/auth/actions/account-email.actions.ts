"use server";
import { cookies } from "next/headers";
import { getClient } from "@/lib/graphql/apollo-server";
import {
  ResendVerificationEmailDocument,
  RequestPasswordResetDocument,
  VerifyEmailDocument,
  ResetPasswordDocument,
} from "@/lib/graphql/generated";

const options = { fetchPolicy: "no-cache", errorPolicy: "none" } as const;
export async function resendVerification() {
  const token = (await cookies()).get("instamoments_session")?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
  const { data } = await getClient().mutate({
    ...options,
    mutation: ResendVerificationEmailDocument,
    context: { headers: { cookie: "instamoments_session=" + token } },
  });
  return data?.resendVerificationEmail === true;
}
export async function requestReset(email: string) {
  const { data } = await getClient().mutate({
    ...options,
    mutation: RequestPasswordResetDocument,
    variables: { email },
  });
  return data?.requestPasswordReset === true;
}
export async function confirmEmail(token: string) {
  const { data } = await getClient().mutate({
    ...options,
    mutation: VerifyEmailDocument,
    variables: { token },
  });
  return data?.verifyEmail === true;
}
export async function changePassword(token: string, password: string) {
  const { data } = await getClient().mutate({
    ...options,
    mutation: ResetPasswordDocument,
    variables: { token, password },
  });
  return data?.resetPassword === true;
}
