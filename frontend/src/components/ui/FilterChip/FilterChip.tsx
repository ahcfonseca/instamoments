import type { ComponentProps, ReactNode } from "react";

type FilterChipProps = Pick<
  ComponentProps<"input">,
  "checked" | "disabled" | "onChange"
> & {
  name: string;
  value: string;
  icon: ReactNode;
  children: string;
};

export function FilterChip({ icon, children, ...props }: FilterChipProps) {
  return (
    <label className="type-action flex min-h-target min-w-target cursor-pointer items-center gap-2 rounded-chip border border-control-border bg-paper px-2.5 has-checked:border-accent has-checked:bg-wash has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-not-allowed has-disabled:bg-disabled">
      <input {...props} type="radio" className="peer sr-only" />
      <span
        aria-hidden="true"
        className="motion-safe:transition-transform motion-safe:peer-checked:scale-110"
      >
        {icon}
      </span>
      {children}
      <span aria-hidden="true" className="invisible peer-checked:visible">
        ✓
      </span>
    </label>
  );
}
