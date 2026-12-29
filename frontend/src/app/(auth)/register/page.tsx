import { GuestOnly } from "@/features/auth/components/GuestOnly";
import type { Metadata } from "next";
import { AuthNavigation } from "@/features/auth/components/AuthNavigation";
import { RegisterForm } from "@/features/auth/components/RegisterForm";

export const metadata: Metadata = {
  title: "Create account",
};

export default function RegisterPage() {
  return (
    <GuestOnly>
      <main className="flex flex-1 justify-center px-6 py-6 md:items-center">
        <section
          aria-labelledby="register-title"
          className="flex w-full max-w-104 flex-col gap-5"
        >
          <h1 id="register-title" className="type-title md:type-editorial">
            Create your account.
          </h1>

          <RegisterForm />
          <AuthNavigation destination="/login" />
        </section>
      </main>
    </GuestOnly>
  );
}
