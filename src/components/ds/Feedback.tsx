import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cx } from "./cx";

const ALERTS = {
  info: { box: "bg-brand-50 border-brand-200 text-brand-800", Icon: Info },
  ok: { box: "bg-ok-bg border-ok-fg/20 text-ok-fg", Icon: CircleCheck },
  warn: { box: "bg-warn-bg border-warn-fg/20 text-warn-fg", Icon: TriangleAlert },
  bad: { box: "bg-bad-bg border-bad-fg/20 text-bad-fg", Icon: CircleAlert },
};

export function Alert({ tone = "info", title, children }: { tone?: keyof typeof ALERTS; title: string; children?: React.ReactNode }) {
  const { box, Icon } = ALERTS[tone];
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={cx("flex gap-3 rounded-control border px-4 py-3", box)}>
      <Icon size={18} className="shrink-0 mt-px" aria-hidden />
      <div className="min-w-0 text-body">
        <div className="font-semibold">{title}</div>
        {children && <div className="opacity-90">{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
      <span className="size-12 rounded-full bg-ink-100 text-ink-600 grid place-items-center">{icon}</span>
      <div className="text-heading font-semibold text-ink-900">{title}</div>
      {children && <p className="text-body text-ink-500 max-w-80">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Progress({ value, max = 100, label }: { value: number; max?: number; label: string }) {
  const percent = max ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between gap-3 text-label mb-1.5">
        <span className="text-ink-600 truncate">{label}</span>
        <span className="font-semibold text-ink-900 tabular-nums">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-ink-100 overflow-hidden">
        <div className="h-full rounded-full bg-brand-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
