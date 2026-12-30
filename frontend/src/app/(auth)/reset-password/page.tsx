import { AccountEmailForm } from "@/features/auth/components/AccountEmailForm";
export const metadata = { title: "Choose a new password" };
export default function Page() {
  return (
    <main className="flex flex-1 justify-center px-6 py-6 md:items-center">
      <section className="flex w-full max-w-104 flex-col gap-4 md:gap-5">
        <h1 className="type-title md:type-editorial">Choose a new password</h1>
        <AccountEmailForm mode="reset-password" />
      </section>
    </main>
  );
}
