"use client";

import { useState, useTransition, type ChangeEvent, type SubmitEvent } from "react";
import { createUserSchema, type CreateUserDto } from "@instamoments/validation";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { registerAction } from "../../actions/register.actions";

type FormErrors = Partial<Record<keyof CreateUserDto, string>>;

export function RegisterForm() {
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [registeredUsername, setRegisteredUsername] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    if (!submitted) return;

    setServerError(null);

    const { name, value } = event.currentTarget;

    if (!Object.hasOwn(createUserSchema.shape, name)) return;

    const field = name as keyof CreateUserDto;
    const result = createUserSchema.shape[field].safeParse(value);
    const message = result.error?.issues[0]?.message;

    if (errors[field] === message) return;

    setErrors((previous) => {
      const next = { ...previous };

      if (message) next[field] = message;
      else delete next[field];

      return next;
    });
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) return;

    setSubmitted(true);
    setServerError(null);

    const formData = new FormData(event.currentTarget);

    const result = createUserSchema.safeParse({
      displayName: formData.get("displayName"),
      username: formData.get("username"),
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!result.success) {
      const fieldErrors: FormErrors = {};

      for (const issue of result.error.issues) {
        const field = issue.path[0];

        if (
          field === "displayName" ||
          field === "username" ||
          field === "email" ||
          field === "password"
        ) {
          fieldErrors[field] ??= issue.message;
        }
      }

      setErrors(fieldErrors);
      return;
    }

    setErrors({});

    startTransition(async () => {
      try {
        const response = await registerAction(result.data);

        if (!response.success) {
          setServerError(response.message);
          return;
        }

        setRegisteredUsername(response.username);
      } catch {
        setServerError("Unable to reach the server. Please try again.");
      }
    });
  }

  if (registeredUsername) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <h2 className="type-subtitle">Account created!</h2>
        <p className="type-body">
          Check your inbox to verify your email. You can request a new link after signing
          in.
        </p>

        <p className="type-body text-muted">
          Welcome to Instamoments, @{registeredUsername}.
        </p>
      </div>
    );
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isPending}
      className="flex flex-col gap-1.5"
    >
      <TextField
        reserveErrorSpace
        label="Name"
        name="displayName"
        placeholder="Your name"
        autoComplete="name"
        onChange={handleChange}
        disabled={isPending}
        required
        {...(errors.displayName && { error: errors.displayName })}
      />

      <TextField
        reserveErrorSpace
        label="Username"
        name="username"
        placeholder="yourusername"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        onChange={handleChange}
        disabled={isPending}
        required
        {...(errors.username && { error: errors.username })}
      />

      <TextField
        reserveErrorSpace
        label="Email"
        name="email"
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
        onChange={handleChange}
        disabled={isPending}
        required
        {...(errors.email && { error: errors.email })}
      />

      <TextField
        reserveErrorSpace
        label="Password"
        name="password"
        type="password"
        placeholder="At least 15 characters"
        autoComplete="new-password"
        onChange={handleChange}
        disabled={isPending}
        required
        {...(errors.password && { error: errors.password })}
      />

      {serverError && (
        <p role="alert" className="type-caption text-danger mb-2">
          {serverError}
        </p>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
