import type { ReactNode } from "react";

export function ActivityIndicator({
  unread,
  children,
}: {
  unread: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`type-action flex min-h-14 items-center gap-2 rounded-control p-4 ${unread ? "bg-wash text-accent" : "bg-paper text-muted"}`}
    >
      {unread && (
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" />
      )}
      <span>
        <span className="sr-only">{unread ? "Unread: " : "Read: "}</span>
        {children}
      </span>
    </div>
  );
}
