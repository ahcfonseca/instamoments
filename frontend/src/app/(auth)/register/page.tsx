import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/components/RegisterForm";

export const metadata: Metadata = {
  title: "Create account | Instamoments",
};

export default function RegisterPage() {
  return (
    <main className="flex flex-1 justify-center px-6 py-6 md:items-center">
      <section
        aria-labelledby="register-title"
        className="flex w-full max-w-104 flex-col gap-5"
      >
        <h1 id="register-title" className="type-title md:type-editorial">
          Create your account.
        </h1>

        <RegisterForm />
      </section>
    </main>
  );
}
