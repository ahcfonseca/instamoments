import { useId, type ComponentProps } from "react";

type TextFieldProps = Omit<ComponentProps<"input">, "type" | "children"> & {
  type?: "text" | "email" | "password" | "search" | "tel" | "url";
  label: string;
  error?: string;
  reserveErrorSpace?: boolean;
};

export function TextField({
  label,
  error,
  reserveErrorSpace = false,
  id,
  type = "text",
  className = "",
  "aria-describedby": hint,
  ...props
}: TextFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;
  const description = [hint, error && errorId].filter(Boolean).join(" ");
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={fieldId} className="type-action">
        {label}
      </label>
      <input
        {...props}
        id={fieldId}
        type={type}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={description || undefined}
        className={`type-body min-h-target w-full min-w-0 rounded-control border border-control-border bg-paper px-4 py-[11px] placeholder:text-muted focus:border-accent focus:outline-2 focus:-outline-offset-2 focus:outline-accent aria-invalid:border-danger disabled:border-rule disabled:bg-disabled disabled:text-muted ${className}`}
      />
      {(reserveErrorSpace || error) && (
        <p
          id={errorId}
          role={error ? "alert" : undefined}
          className={`type-caption text-danger wrap-anywhere ${
            reserveErrorSpace
              ? "-mt-1 min-h-[1lh] motion-safe:transition-opacity motion-safe:duration-150"
              : ""
          } ${error ? "opacity-100" : "opacity-0"}`}
        >
          {error}
        </p>
      )}
    </div>
  );
}
