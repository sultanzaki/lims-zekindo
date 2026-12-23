import { cx } from "./cx";

const VARIANTS = {
  primary: "bg-brand-600 text-ink-0 hover:bg-brand-700",
  secondary: "bg-ink-0 text-ink-700 border border-ink-200 hover:border-ink-300 hover:bg-ink-50",
  ghost: "text-brand-700 hover:bg-brand-50",
  success: "bg-ok-solid text-ink-0 hover:brightness-110",
  danger: "bg-bad-solid text-ink-0 hover:brightness-110",
};

const SIZES = { sm: "h-8 px-3 text-label", md: "h-10 px-4 text-body", lg: "h-12 px-5 text-heading" };

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  icon?: React.ReactNode;
  busy?: boolean;
};

export default function Button({ variant = "primary", size = "md", icon, busy, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap cursor-pointer transition",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
        "active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed",
        VARIANTS[variant],
        SIZES[size],
        className
      )}
    >
      {busy ? <span aria-hidden className="size-3.5 rounded-full border-2 border-current border-r-transparent animate-spin" /> : icon}
      {children}
    </button>
  );
}
