"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { resendVerification } from "../../actions/account-email.actions";
export function VerificationReminder() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("Check your inbox to verify your email.");
  return (
    <section className="grid gap-2">
      <p role="status" className="type-body">
        {message}
      </p>
      <Button
        disabled={pending}
        variant="secondary"
        onClick={() =>
          start(async () => {
            try {
              setMessage(
                (await resendVerification())
                  ? "Verification link sent. Check your inbox."
                  : "Check your inbox or try again in a minute.",
              );
            } catch {
              setMessage("Unable to send the link. Please try again.");
            }
          })
        }
      >
        {pending ? "Sending..." : "Resend verification email"}
      </Button>
    </section>
  );
}
