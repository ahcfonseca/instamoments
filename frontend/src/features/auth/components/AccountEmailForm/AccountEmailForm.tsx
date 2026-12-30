"use client";
import { useState, useTransition, type SubmitEvent } from "react";
import Link from "next/link";
import { emailSchema, passwordSchema } from "@instamoments/validation";
import { TextField } from "@/components/ui/TextField";
import { Button } from "@/components/ui/Button";
import {
  changePassword,
  confirmEmail,
  requestReset,
} from "../../actions/account-email.actions";

const copy = {
  "verify-email": ["Verify email", "Email verified. You can return to your account."],
  "forgot-password": [
    "Send reset link",
    "If an account exists for this email, check your inbox for a reset link. You can request another in a minute.",
  ],
  "reset-password": [
    "Save new password",
    "Your password has been changed. Sign in again on each device.",
  ],
} as const;

export function AccountEmailForm({ mode }: { mode: keyof typeof copy }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [label, success] = copy[mode];
  const forgot = mode === "forgot-password";
  const verify = mode === "verify-email";
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    const fields = new FormData(event.currentTarget);
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    const email = emailSchema.safeParse(fields.get("email"));
    const password = passwordSchema.safeParse(fields.get("password"));
    if (forgot && !email.success) return setError("Enter a valid email address.");
    if (!forgot && !token) return setError("Open the link in your email to continue.");
    if (mode === "reset-password") {
      if (!password.success) return setError("Use between 15 and 128 characters.");
      if (password.data !== fields.get("confirm"))
        return setError("The passwords do not match.");
    }
    start(async () => {
      try {
        const ok = forgot
          ? await requestReset(email.data!)
          : verify
            ? await confirmEmail(token)
            : await changePassword(token, password.data!);
        if (!ok) {
          setError(
            forgot
              ? "Please try again later."
              : "This link is invalid or expired. Request a new link.",
          );
          return;
        }
        if (!forgot) window.history.replaceState(null, "", window.location.pathname);
        setDone(true);
      } catch {
        setError("Something went wrong. Please try again later.");
      }
    });
  }
  return (
    <>
      {done ? (
        <p role="status" className="type-body">
          {success}
        </p>
      ) : (
        <form method="post" onSubmit={submit} className="grid gap-4">
          {forgot ? (
            <TextField
              name="email"
              type="email"
              label="Email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          ) : verify ? (
            <p className="type-body">
              Confirm this email address for your Instamoments account.
            </p>
          ) : (
            <>
              <TextField
                label="New password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 15 characters"
                required
              />
              <TextField
                label="Confirm new password"
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
              />
            </>
          )}
          {error && (
            <p role="alert" className="type-caption text-danger">
              {error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Please wait..." : label}
          </Button>
        </form>
      )}
      {mode === "reset-password" && error && (
        <Link href="/forgot-password" className="type-action underline">
          Request a new link
        </Link>
      )}
      <Link
        href={verify ? "/" : "/login"}
        className="type-action min-h-target rounded-control border border-rule bg-paper flex items-center justify-center"
      >
        {verify ? "Go to account" : "Back to sign in"}
      </Link>
    </>
  );
}
