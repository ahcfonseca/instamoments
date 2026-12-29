import { GuestOnly } from "@/features/auth/components/GuestOnly";
import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { AuthNavigation } from "@/features/auth/components/AuthNavigation";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <GuestOnly>
      <main className="flex flex-1 justify-center px-6 py-6 md:items-center">
        <section
          aria-labelledby="login-title"
          className="flex w-full max-w-104 flex-col gap-4 md:gap-5"
        >
          <h1 id="login-title" className="type-title md:type-editorial">
            Welcome back.
          </h1>
          <LoginForm />
          <AuthNavigation destination="/register" />
        </section>
      </main>
    </GuestOnly>
  );
}
