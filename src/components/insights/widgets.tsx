import Link from "next/link";

/** A row of analysis panels above a list. Desktop only. */
export function InsightRow({ children }: { children: React.ReactNode }) {
  return <div className="hidden md:grid md:grid-cols-2 xl:grid-cols-3 gap-4">{children}</div>;
}

export function Widget({
  title,
  href,
  linkLabel = "View all",
  children,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-card border border-line rounded-card shadow-raise p-5 flex flex-col min-w-0">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-body font-semibold text-fg">{title}</h2>
        {href && <Link href={href} className="text-label font-semibold text-link whitespace-nowrap">{linkLabel}</Link>}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-label text-fg-muted py-4 text-center my-auto">{children}</p>;
}

/** Horizontal bars for a breakdown: one hue, the figure always written out. */
export function Bars({ rows, empty = "Nothing to show yet." }: { rows: { label: string; value: number; href?: string }[]; empty?: string }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (max === 0) return <Empty>{empty}</Empty>;
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((r) => {
        const content = (
          <>
            <div className="flex justify-between gap-3 text-label mb-1">
              <span className="text-fg-muted truncate">{r.label}</span>
              <span className="font-semibold text-fg tabular-nums">{r.value}</span>
            </div>
            <div className="h-1.5 rounded-full bg-sunken overflow-hidden">
              <div className="h-full rounded-full bg-action" style={{ width: `${(r.value / max) * 100}%` }} />
            </div>
          </>
        );
        return r.href ? (
          <Link key={r.label} href={r.href} className="block hover:opacity-80">{content}</Link>
        ) : (
          <div key={r.label}>{content}</div>
        );
      })}
    </div>
  );
}

export function Items({
  rows,
  empty = "Nothing to show yet.",
}: {
  rows: { key: string; title: string; subtitle?: string; meta?: string; href?: string; danger?: boolean }[];
  empty?: string;
}) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return (
    <div className="flex flex-col">
      {rows.map((r) => {
        const content = (
          <div className="flex items-center justify-between gap-3 py-2 border-t border-line-soft first:border-t-0">
            <div className="min-w-0">
              <div className="text-label font-semibold text-fg truncate">{r.title}</div>
              {r.subtitle && <div className="text-caption text-fg-muted truncate">{r.subtitle}</div>}
            </div>
            {r.meta && <div className={`text-caption font-semibold whitespace-nowrap ${r.danger ? "text-bad-fg" : "text-fg-muted"}`}>{r.meta}</div>}
          </div>
        );
        return r.href ? (
          <Link key={r.key} href={r.href} className="block hover:bg-sunken/60 -mx-2 px-2 rounded-control">{content}</Link>
        ) : (
          <div key={r.key}>{content}</div>
        );
      })}
    </div>
  );
}
