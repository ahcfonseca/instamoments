import type { ComponentProps } from "react";
import styles from "./Button.module.css";

const variants = {
  primary: "bg-brand-gradient text-paper",
  secondary: "border border-rule bg-paper text-ink",
  danger: "bg-danger text-paper",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
};

export function Button({
  variant = "primary",
  type = "button",
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const appearance = disabled
    ? "bg-disabled text-muted cursor-not-allowed"
    : variants[variant];
  return (
    <button
      {...props}
      type={type}
      disabled={disabled}
      className={`${styles.button} type-action inline-flex min-h-target min-w-target items-center justify-center gap-2 rounded-control px-5 py-3 enabled:cursor-pointer enabled:hover:brightness-95 enabled:active:brightness-90 ${appearance} ${className}`}
    />
  );
}
