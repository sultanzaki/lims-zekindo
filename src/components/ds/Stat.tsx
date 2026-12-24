import { cx } from "./cx";

export function StatGroup({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-card border border-line/70 rounded-card shadow-raise grid grid-cols-2 md:flex md:divide-x md:divide-line-soft">
      {children}
    </div>
  );
}

export function Stat({ label, value, hint, tone = "default", icon }: { label: string; value: React.ReactNode; hint?: string; tone?: "default" | "bad"; icon?: React.ReactNode }) {
  return (
    <div className="flex-1 min-w-0 px-5 py-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-label text-fg-muted truncate">{label}</div>
        <div className={cx("text-display font-semibold tabular-nums", tone === "bad" ? "text-bad-fg" : "text-fg")}>{value}</div>
        {hint && <div className="text-caption text-fg-muted">{hint}</div>}
      </div>
      {icon && <span className={cx("size-9 rounded-control grid place-items-center shrink-0", tone === "bad" ? "bg-bad-bg text-bad-fg" : "bg-brand-50 text-link")}>{icon}</span>}
    </div>
  );
}
