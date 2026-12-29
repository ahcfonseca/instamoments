"use client";

import { unstable_rethrow } from "next/navigation";

import { useState, useTransition, type SubmitEvent } from "react";
import { loginSchema } from "@instamoments/validation";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { loginAction } from "../../actions/login.action";

export function LoginForm() {
  const [submitted, setSubmitted] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const result = loginSchema.safeParse({
      email: form.get("email"),
      password: form.get("password"),
    });
    setSubmitted(true);
    setMessage("");
    setEmailError("");
    setPasswordError("");
    if (!result.success) {
      for (const issue of result.error.issues) {
        if (issue.path[0] === "email") setEmailError(issue.message);
        if (issue.path[0] === "password") setPasswordError(issue.message);
      }
      return;
    }
    startTransition(async () => {
      try {
        setMessage(await loginAction(result.data));
      } catch (error) {
        unstable_rethrow(error);
        setMessage("Unable to reach the server. Please try again.");
      }
    });
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending}
      className="grid gap-1"
    >
      <TextField
        label="Email"
        type="email"
        name="email"
        autoComplete="username"
        placeholder="you@example.com"
        autoCapitalize="none"
        spellCheck={false}
        required
        disabled={pending}
        reserveErrorSpace
        error={emailError}
        onChange={(event) => {
          setMessage("");
          if (submitted)
            setEmailError(
              loginSchema.shape.email.safeParse(event.target.value).error?.issues[0]
                ?.message ?? "",
            );
        }}
      />
      <TextField
        label="Password"
        type="password"
        name="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        required
        disabled={pending}
        reserveErrorSpace
        error={passwordError}
        onChange={(event) => {
          setMessage("");
          if (submitted)
            setPasswordError(
              loginSchema.shape.password.safeParse(event.target.value).error?.issues[0]
                ?.message ?? "",
            );
        }}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in..." : "Sign in"}
      </Button>
      {message && (
        <p role="alert" className="type-action text-danger mt-2">
          {message}
        </p>
      )}
    </form>
  );
}
