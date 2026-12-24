import { cx } from "./cx";

const VARIANTS = {
  primary: "bg-action text-action-fg hover:bg-action-hover",
  secondary: "bg-card text-fg-secondary border border-line hover:border-line-strong hover:bg-page",
  ghost: "text-link hover:bg-brand-50",
  success: "bg-ok-solid text-action-fg hover:brightness-110",
  danger: "bg-bad-solid text-action-fg hover:brightness-110",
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
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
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
