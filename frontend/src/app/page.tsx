import { Suspense } from "react";
import { redirect } from "next/navigation";
import { VerificationReminder } from "@/features/auth/components/VerificationReminder";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { TextLink } from "@/components/ui/TextLink";
import { getSession } from "@/features/auth/services/get-session";
import { SessionUnavailable } from "@/features/auth/components/SessionUnavailable";

async function SignedInHome() {
  const session = await getSession();
  if (session.status === "guest") redirect("/login");
  if (session.status === "unavailable") return <SessionUnavailable />;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-16 wrap-anywhere">
      <h1 className="type-title sm:type-display">Instamoments</h1>
      <p className="type-subtitle">Welcome, {session.user.displayName}!</p>
      <p className="type-body text-muted">Signed in as @{session.user.username}</p>
      <p className="type-body">
        Share your moments and discover stories through photography.
      </p>
      {session.user.emailVerified ? (
        <p className="type-caption">Email verified</p>
      ) : (
        <VerificationReminder />
      )}
      <div>
        <TextLink href="/settings/security">Security settings</TextLink>
      </div>
      <LogoutButton />
    </main>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <p className="p-6" role="status">
          Checking session...
        </p>
      }
    >
      <SignedInHome />
    </Suspense>
  );
}
