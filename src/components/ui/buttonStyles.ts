export type ButtonVariant = "primary" | "secondary" | "outlineDanger" | "success" | "ghost";
export type ButtonSize = "md" | "sm";

// Same look as components/ds/Button, with the full-width phone sizes these screens need.
const base =
  "inline-flex items-center justify-center gap-2 rounded-control font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-action text-action-fg hover:bg-action-hover",
  secondary: "bg-card text-fg-secondary border border-line hover:border-line-strong hover:bg-page",
  outlineDanger: "bg-card text-bad-fg border border-bad-solid/30 hover:bg-bad-bg",
  success: "bg-ok-solid text-action-fg hover:brightness-110",
  ghost: "bg-sunken text-fg hover:bg-line",
};

const sizes: Record<ButtonSize, string> = {
  md: "text-heading py-3 px-5 min-h-12 md:text-body md:py-2 md:px-4 md:min-h-10",
  sm: "text-label py-2 px-4 min-h-10 md:px-3 md:min-h-8",
};

export function buttonClass(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  fullWidth = true,
  extra = ""
) {
  return [base, variants[variant], sizes[size], fullWidth ? "w-full" : "", extra].filter(Boolean).join(" ");
}
