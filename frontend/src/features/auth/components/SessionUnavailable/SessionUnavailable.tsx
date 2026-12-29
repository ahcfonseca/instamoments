"use client";

import { Button } from "@/components/ui/Button";

export function SessionUnavailable() {
  return (
    <main className="mx-auto max-w-104 space-y-5 px-6 py-16">
      <h1 className="type-title">We couldn&apos;t check your session.</h1>
      <p className="type-body" role="alert">
        Please check your connection and try again.
      </p>
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </main>
  );
}
