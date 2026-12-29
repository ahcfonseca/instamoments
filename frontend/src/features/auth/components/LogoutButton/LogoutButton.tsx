"use client";

import { unstable_rethrow } from "next/navigation";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { logoutAction } from "../../actions/logout.action";

export function LogoutButton() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function signOut() {
    setMessage("");
    startTransition(async () => {
      try {
        setMessage(await logoutAction());
      } catch (error) {
        unstable_rethrow(error);
        setMessage("Unable to reach the server. Please try again.");
      }
    });
  }

  return (
    <div className="space-y-2">
      <Button variant="secondary" onClick={signOut} disabled={pending}>
        {pending ? "Signing out..." : "Sign out"}
      </Button>
      {message && (
        <p className="type-action text-danger" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
