import Link from "next/link";

export function AuthNavigation({ destination }: { destination: "/login" | "/register" }) {
  const signIn = destination === "/login";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="type-caption text-muted">
        {signIn ? "Already have an account?" : "Don't have an account?"}
      </span>
      <Link
        href={destination}
        className="type-action min-h-target rounded-control border border-rule bg-paper px-5 py-3 hover:bg-wash"
      >
        {signIn ? "Sign in" : "Create account"}
      </Link>
    </div>
  );
}
