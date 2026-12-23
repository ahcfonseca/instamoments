import { useId, type ComponentProps } from "react";
import styles from "./Dialog.module.css";

type DialogProps = Pick<ComponentProps<"dialog">, "ref" | "onClose" | "children"> & {
  title: string;
};

export function Dialog({ title, children, ...props }: DialogProps) {
  const heading = useId();
  return (
    <dialog
      {...props}
      aria-labelledby={heading}
      className={`${styles.dialog} m-auto max-h-[90dvh] w-[min(26rem,90vw)] overflow-y-auto rounded-confirm bg-paper p-6 text-ink backdrop:bg-dark/40 backdrop:backdrop-blur-overlay`}
    >
      <h2 className="type-subtitle mb-3" id={heading}>
        {title}
      </h2>
      {children}
    </dialog>
  );
}
