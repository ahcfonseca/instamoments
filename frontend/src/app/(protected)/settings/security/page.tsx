import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TextLink } from "@/components/ui/TextLink";
import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";
import { SessionUnavailable } from "@/features/auth/components/SessionUnavailable";
import { getSession } from "@/features/auth/services/get-session";

export const metadata: Metadata = {
  title: "Security settings",
};

async function SecuritySettings() {
  const session = await getSession();

  if (session.status === "guest") {
    redirect("/login");
  }

  if (session.status === "unavailable") {
    return <SessionUnavailable />;
  }

  return (
    <main className="mx-auto w-full max-w-120 px-6 py-10 md:py-16">
      <div className="flex flex-col gap-6">
        <TextLink href="/" className="type-action self-start">
          Back to home
        </TextLink>

        <header className="flex flex-col gap-3">
          <h1 className="type-title md:type-editorial">Change password</h1>

          <p className="type-body text-muted">
            Manage the password for @{session.user.username}.
          </p>
        </header>

        <ChangePasswordForm />
        <section className="grid gap-2 border-t border-rule pt-6">
          <h2 className="type-subtitle">Devices</h2>
          <TextLink href="/settings/sessions" className="justify-self-start">
            Manage active sessions
          </TextLink>
        </section>
      </div>
    </main>
  );
}

export default function SecurityPage() {
  return (
    <Suspense
      fallback={
        <p className="p-6" role="status">
          Checking session...
        </p>
      }
    >
      <SecuritySettings />
    </Suspense>
  );
}
