import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSession } from "../../services/get-session";
import { SessionUnavailable } from "../SessionUnavailable";

async function CheckGuest({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (session.status === "authenticated") redirect("/");
  if (session.status === "unavailable") return <SessionUnavailable />;
  return children;
}

export function GuestOnly({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <p role="status" className="m-auto">
          Checking session...
        </p>
      }
    >
      <CheckGuest>{children}</CheckGuest>
    </Suspense>
  );
}
