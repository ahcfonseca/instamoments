import Image from "next/image";
import type { ReactNode } from "react";

type AuthLayoutProps = {
  children: ReactNode;
};

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-center bg-paper px-5 py-3">
        <div className="flex items-center gap-2">
          <div className="bg-brand-gradient rounded-control p-2">
            <Image src="/images/brand-mark.svg" alt="" width={18} height={18} />
          </div>

          <span className="type-subtitle">Instamoments</span>
        </div>
      </header>

      {children}
    </div>
  );
}
