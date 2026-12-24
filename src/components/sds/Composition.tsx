import Link from "next/link";

export type RangeRow = { key: string; title: string; subtitle?: string; href?: string; text: string | null; min: number | null; max: number | null };

// A range chart rather than a pie: concentrations are ranges and do not add up
// to 100%. The dark part is certainly present, the light part may be.
export default function RangeRows({ rows }: { rows: RangeRow[] }) {
  return (
    <div>
      <div className="flex flex-wrap gap-4 text-caption text-fg-muted mb-3">
        <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-[2px] bg-action-hover" />Minimum content</span>
        <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-[2px] bg-brand-300" />Possible additional content</span>
      </div>
      <div className="hidden sm:grid grid-cols-[minmax(0,220px)_1fr_90px] gap-4 text-caption text-fg-muted">
        <span />
        <span className="flex justify-between"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></span>
        <span />
      </div>
      {rows.map((row) => (
        <div key={row.key} className="grid grid-cols-[1fr_auto] sm:grid-cols-[minmax(0,220px)_1fr_90px] gap-x-4 gap-y-1.5 items-center py-2.5 border-t border-line-soft">
          <div className="min-w-0">
            {row.href ? (
              <Link href={row.href} className="text-body font-semibold text-fg hover:text-link break-words">{row.title}</Link>
            ) : (
              <div className="text-body font-semibold text-fg break-words">{row.title}</div>
            )}
            {row.subtitle && <div className="text-caption text-fg-muted break-words">{row.subtitle}</div>}
          </div>
          <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto relative h-3 rounded bg-sunken overflow-hidden">
            {row.min != null && row.max != null && (
              <>
                <span className="absolute inset-y-0 left-0 bg-action-hover" style={{ width: `${row.min}%` }} />
                <span className="absolute inset-y-0 bg-brand-300 rounded-r" style={{ left: `${row.min}%`, width: `${Math.max(row.max - row.min, 0.8)}%` }} />
              </>
            )}
          </div>
          <div className="text-right text-label font-semibold text-fg tabular-nums">
            {row.text ? (row.text.includes("%") ? row.text : `${row.text}%`) : "Not stated"}
          </div>
        </div>
      ))}
    </div>
  );
}
