"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { changePasswordSchema } from "@instamoments/validation";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { changePasswordAction } from "../../actions/change-password.action";

type FormErrors = {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
};

export function ChangePasswordForm() {
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) return;

    setErrors({});
    setServerError(null);
    setSuccess(false);

    const form = event.currentTarget;
    const formData = new FormData(form);

    const currentPassword = formData.get("currentPassword");
    const newPassword = formData.get("newPassword");
    const confirmPassword = formData.get("confirmPassword");

    const validation = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
    });

    const fieldErrors: FormErrors = {};

    if (!validation.success) {
      for (const issue of validation.error.issues) {
        const field = issue.path[0];

        if (field === "currentPassword" || field === "newPassword") {
          fieldErrors[field] ??= issue.message;
        }
      }
    }

    if (!confirmPassword) {
      fieldErrors.confirmPassword = "Confirm your new password.";
    } else if (newPassword !== confirmPassword) {
      fieldErrors.confirmPassword = "Passwords do not match.";
    }

    if (!validation.success || Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    startTransition(async () => {
      try {
        const result = await changePasswordAction(validation.data);

        if (!result.success) {
          setServerError(result.message);
          return;
        }

        form.reset();
        setSuccess(true);
      } catch {
        setServerError(
          "We couldn't confirm your password change. Please try signing in again.",
        );
      }
    });
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-2"
    >
      <TextField
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your current password"
        disabled={isPending}
        reserveErrorSpace
        error={errors.currentPassword ?? ""}
      />

      <TextField
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        placeholder="At least 15 characters"
        disabled={isPending}
        reserveErrorSpace
        error={errors.newPassword ?? ""}
      />

      <TextField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        placeholder="Repeat your new password"
        disabled={isPending}
        reserveErrorSpace
        error={errors.confirmPassword ?? ""}
      />

      <p className="type-caption text-muted">
        Changing your password will sign you out of all other devices.
      </p>

      {serverError && (
        <p role="alert" className="type-caption text-danger">
          {serverError}
        </p>
      )}

      {success && (
        <p role="status" className="type-body">
          Your password has been changed successfully.
        </p>
      )}

      <Button type="submit" disabled={isPending} className="mt-4">
        {isPending ? "Changing password..." : "Change password"}
      </Button>
    </form>
  );
}
