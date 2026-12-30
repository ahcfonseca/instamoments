import { Suspense } from "react";
import { redirect } from "next/navigation";
import { TextLink } from "@/components/ui/TextLink";
import { SessionList } from "@/features/auth/components/SessionList";
import { SessionUnavailable } from "@/features/auth/components/SessionUnavailable";
import { loadSessions } from "@/features/auth/actions/sessions.actions";

export const metadata = { title: "Where you're logged in" };

async function Devices() {
  const result = await loadSessions();
  if (result.status === "guest") redirect("/login");
  if (result.status !== "ready") return <SessionUnavailable />;
  return (
    <main className="mx-auto max-w-2xl space-y-7 px-6 py-10 md:py-16">
      <TextLink
        className="inline-flex items-center min-h-target type-action"
        href="/settings/security"
      >
        Back to security
      </TextLink>
      <header className="space-y-3">
        <h1 className="type-title">Where you&apos;re logged in</h1>
        <p className="type-body text-muted">
          Each sign-in creates a session. You may see the same device more than once.
        </p>
      </header>
      <SessionList key={JSON.stringify(result.page)} initial={result.page} />
    </main>
  );
}
export default function SessionsPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-6">
          Loading sessions...
        </p>
      }
    >
      <Devices />
    </Suspense>
  );
}
