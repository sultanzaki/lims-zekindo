import { cx } from "./cx";

export function Table({ head, children }: { head: (string | { label: string; align?: "right" })[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-body">
        <thead>
          <tr className="border-y border-ink-100 bg-ink-50">
            {head.map((h) => {
              const column = typeof h === "string" ? { label: h } : h;
              return (
                <th key={column.label} className={cx("px-5 py-2.5 text-caption font-semibold text-ink-500 uppercase tracking-wider whitespace-nowrap", column.align === "right" && "text-right")}>
                  {column.label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">{children}</tbody>
      </table>
    </div>
  );
}

export function Row({ children }: { children: React.ReactNode }) {
  return <tr className="hover:bg-brand-50/60 transition-colors">{children}</tr>;
}

export function Cell({ children, align, muted, strong, nowrap }: { children: React.ReactNode; align?: "right"; muted?: boolean; strong?: boolean; nowrap?: boolean }) {
  return (
    <td className={cx("px-5 py-3 align-middle", align === "right" && "text-right tabular-nums whitespace-nowrap", nowrap && "whitespace-nowrap", muted && "text-ink-500", strong && "font-semibold text-ink-900")}>
      {children}
    </td>
  );
}
