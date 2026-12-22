"use client";

import { useFormStatus } from "react-dom";
import { buttonClass, type ButtonVariant, type ButtonSize } from "./buttonStyles";

export default function Button({
  variant = "primary",
  size = "md",
  fullWidth = true,
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}) {
  // True only inside a form whose action is running.
  const { pending } = useFormStatus();
  const busy = pending && props.type !== "button";
  return (
    <button className={buttonClass(variant, size, fullWidth, className)} aria-busy={busy || undefined} {...props}>
      {busy && <span aria-hidden className="w-3.5 h-3.5 rounded-full border-2 border-current border-r-transparent animate-spin shrink-0" />}
      {children}
    </button>
  );
}
