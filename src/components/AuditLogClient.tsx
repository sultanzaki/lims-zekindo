"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatDateTime, dayGroupLabel } from "@/lib/format";
import { auditActionInfo, AUDIT_CATEGORY_STYLE, type AuditCategory } from "@/lib/audit-labels";
import EmptyState from "@/components/ui/EmptyState";
import { loadOlderAuditEntriesAction } from "@/lib/actions/audit";

type Entry = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  entityLabel: string | null;
  detail: string | null;
  metadata: Record<string, { from: unknown; to: unknown }> | null;
  createdAt: Date;
  actorName: string;
};

/** Renders a structured before/after diff (when present) as "field: from → to, ...". */
function metadataSummary(metadata: Entry["metadata"]): string | null {
  if (!metadata) return null;
  const parts = Object.entries(metadata).map(([field, { from, to }]) => `${field}: ${String(from)} → ${String(to)}`);
  return parts.length > 0 ? parts.join(", ") : null;
}

const CATEGORY_OPTIONS: ("All" | AuditCategory)[] = ["All", "create", "approve", "reject", "update", "remove", "security"];
const DAY_GROUP_ORDER = ["Today", "Yesterday", "Earlier"] as const;
// Must match the page-size the server page + loadOlderAuditEntriesAction use.
export const AUDIT_INITIAL_PAGE_SIZE = 500;

function CategoryIcon({ category, color }: { category: AuditCategory; color: string }) {
  const common = { width: 15, height: 15, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (category) {
    case "create":
      return <svg {...common}><path d="M12 8v8M8 12h8" /></svg>;
    case "approve":
      return <svg {...common}><path d="M5 13l4 4L19 7" /></svg>;
    case "reject":
      return <svg {...common}><path d="M6 6l12 12M18 6L6 18" /></svg>;
    case "update":
      return <svg {...common}><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4L16.5 3.5z" /></svg>;
    case "remove":
      return <svg {...common}><path d="M3 6h18" /><path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" /></svg>;
    case "security":
      return <svg {...common}><rect x="4" y="11" width="16" height="9" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>;
  }
}

function csvSafe(v: string) {
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
}

function toCsv(rows: Entry[]) {
  const header = ["Timestamp", "Actor", "Action", "Entity Type", "Entity ID", "Detail"];
  const lines = rows.map((e) => {
    const { label } = auditActionInfo(e.action);
    const detail = [e.detail, metadataSummary(e.metadata)].filter(Boolean).join(" · ");
    return [e.createdAt.toISOString(), e.actorName, label, e.entityType, e.entityLabel ?? e.entityId, detail]
      .map((v) => `"${csvSafe(String(v)).replace(/"/g, '""')}"`)
      .join(",");
  });
  return [header.join(","), ...lines].join("\n");
}

function downloadCsv(rows: Entry[]) {
  const csv = toCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `audit-log-export-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AuditLogClient({ insights,
  entries: initialEntries,
}: { insights?: React.ReactNode;
  entries: Entry[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | AuditCategory>("All");
  const [entries, setEntries] = useState(initialEntries);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(entries.length >= AUDIT_INITIAL_PAGE_SIZE);
  const [loadError, setLoadError] = useState("");

  const enriched = useMemo(
    () => entries.map((e) => ({ ...e, ...auditActionInfo(e.action) })),
    [entries]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((e) => {
      if (category !== "All" && e.category !== category) return false;
      if (!q) return true;
      return (
        e.actorName.toLowerCase().includes(q) ||
        e.label.toLowerCase().includes(q) ||
        e.entityType.toLowerCase().includes(q) ||
        e.entityId.toLowerCase().includes(q) ||
        (e.entityLabel ?? "").toLowerCase().includes(q) ||
        (e.detail ?? "").toLowerCase().includes(q)
      );
    });
  }, [enriched, query, category]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: enriched.length };
    for (const e of enriched) counts[e.category] = (counts[e.category] ?? 0) + 1;
    return counts;
  }, [enriched]);

  const groups = useMemo(
    () =>
      DAY_GROUP_ORDER.map((label) => ({
        label,
        items: filtered.filter((e) => dayGroupLabel(e.createdAt) === label),
      })).filter((g) => g.items.length > 0),
    [filtered]
  );

  return (
    <div className="flex-1 px-5 md:px-9 pt-4.5 md:pt-7 pb-7 md:pb-9 flex flex-col gap-3.5 md:gap-5 md:max-w-[1680px] md:w-full md:mx-auto">
      {/* Desktop header + toolbar */}
      <div className="hidden md:flex md:items-start md:justify-between md:gap-6 md:pr-10">
        <div>
          <div className="text-title font-bold text-fg tracking-tight">Audit Log</div>
          <div className="text-body text-fg-muted mt-0.5">Most recent {entries.length} events</div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 h-[38px] px-3 rounded-control bg-card border border-line w-[260px]">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-ink-400)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by actor, action, or entity…"
              className="border-none bg-transparent text-body text-fg flex-1 outline-none placeholder:text-ink-400 min-w-0"
            />
          </div>
          <button
            onClick={() => downloadCsv(filtered)}
            className="flex items-center gap-1.5 h-[38px] px-4 rounded-control bg-card border border-line text-body font-semibold text-link cursor-pointer"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export CSV
          </button>
        </div>
      </div>

      {/* Mobile header + search (unchanged) */}
      <div className="md:hidden flex items-center justify-between gap-3">
        <div className="text-caption text-fg-muted">Most recent {entries.length} events</div>
        <button onClick={() => downloadCsv(filtered)} className="text-label font-semibold text-link cursor-pointer">
          Export CSV
        </button>
      </div>

      <div className="md:hidden flex items-center gap-2 bg-sunken border border-line rounded-control px-3.5 py-2.5">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-fg-muted)" strokeWidth="2" className="shrink-0">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by actor, action, or entity…"
          className="border-none bg-transparent text-heading text-fg flex-1 outline-none placeholder:text-ink-400 min-w-0"
        />
      </div>

      {insights}

      <div className="relative -mx-5 md:mx-0">
        <div className="flex gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap pb-0.5 px-5 md:px-0">
          {CATEGORY_OPTIONS.map((opt) => {
            const active = category === opt;
            const style = opt === "All" ? null : AUDIT_CATEGORY_STYLE[opt];
            return (
              <button
                key={opt}
                onClick={() => setCategory(opt)}
                className="inline-flex items-center gap-1.5 text-body font-semibold px-3.5 py-2 rounded-full whitespace-nowrap shrink-0 cursor-pointer border transition-colors duration-150"
                style={{
                  background: active ? "var(--color-brand-700)" : "var(--color-card)",
                  color: active ? "var(--color-action-fg)" : "var(--color-fg-secondary)",
                  borderColor: active ? "var(--color-brand-700)" : "var(--color-line)",
                }}
              >
                <span>{opt === "All" ? "All" : style!.label}</span>
                <span className="text-caption font-bold opacity-75 font-mono-data">{categoryCounts[opt] ?? 0}</span>
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none absolute top-0 right-0 bottom-0.5 w-8 bg-gradient-to-l from-page to-transparent md:hidden" />
      </div>

      {/* Mobile: grouped card feed */}
      <div className="flex flex-col md:hidden">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="pt-3 pb-1.5 flex items-baseline justify-between">
              <span className="text-caption font-bold text-fg-muted tracking-[0.08em] uppercase">{group.label}</span>
              <span className="text-caption text-fg-muted font-mono-data">{group.items.length}</span>
            </div>
            <div className="flex flex-col gap-2">
              {group.items.map((e, i) => {
                const style = AUDIT_CATEGORY_STYLE[e.category];
                return (
                  <div
                    key={e.id}
                    className="bg-card border border-line rounded-card shadow-raise p-3.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className="w-8 h-8 rounded-control flex items-center justify-center shrink-0 mt-px"
                        style={{ background: style.bg }}
                      >
                        <CategoryIcon category={e.category} color={style.color} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2.5">
                          <span className="text-body font-semibold text-fg leading-snug">{e.label}</span>
                          <span className="text-caption text-fg-muted whitespace-nowrap shrink-0">{formatDateTime(e.createdAt)}</span>
                        </div>
                        <div className="text-label text-fg-muted mt-0.5">
                          {e.actorName}
                          {" · "}
                          {e.entityType === "Sample" ? (
                            <Link href={`/samples/${e.entityId}`} className="font-mono-data text-link font-semibold">
                              {e.entityType} {e.entityId}
                            </Link>
                          ) : e.entityLabel ? (
                            <span>{e.entityType} · {e.entityLabel}</span>
                          ) : (
                            <span className="font-mono-data">{e.entityType} {e.entityId}</span>
                          )}
                        </div>
                        {[e.detail, metadataSummary(e.metadata)].filter(Boolean).length > 0 && (
                          <div className="text-label text-fg-muted mt-1 leading-snug">
                            {[e.detail, metadataSummary(e.metadata)].filter(Boolean).join(" · ")}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block bg-card border border-line rounded-card shadow-raise overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead>
            <tr className="border-b border-line-soft">
              <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-4">Event</th>
              <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-3">Actor</th>
              <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-3">Entity</th>
              <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-3">Detail</th>
              <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-3 pr-4">Time</th>
            </tr>
          </thead>
          <tbody>
            {groups.flatMap((group) => [
              <tr key={`${group.label}-header`}>
                <td colSpan={5} className="p-0">
                  <div className="px-4 pt-2.5 pb-1 text-caption font-bold text-fg-muted uppercase tracking-wider bg-page">
                    {group.label}
                  </div>
                </td>
              </tr>,
              ...group.items.map((e) => {
                const style = AUDIT_CATEGORY_STYLE[e.category];
                return (
                  <tr key={e.id} className="border-b border-line-soft last:border-b-0 hover:bg-sunken transition-colors">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-[7px] flex items-center justify-center shrink-0" style={{ background: style.bg }}>
                          <CategoryIcon category={e.category} color={style.color} />
                        </div>
                        <span className="text-body font-semibold text-fg whitespace-nowrap">{e.label}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-body text-fg-muted whitespace-nowrap">{e.actorName}</td>
                    <td className="py-2.5 px-3 text-body whitespace-nowrap">
                      {e.entityType === "Sample" ? (
                        <Link href={`/samples/${e.entityId}`} className="font-mono-data text-link font-semibold hover:underline">
                          {e.entityType} {e.entityId}
                        </Link>
                      ) : e.entityLabel ? (
                        <span className="text-fg-muted">{e.entityType} · {e.entityLabel}</span>
                      ) : (
                        <span className="text-fg-muted font-mono-data">{e.entityType} {e.entityId}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-label text-fg-muted max-w-[320px] truncate">
                      {[e.detail, metadataSummary(e.metadata)].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="py-2.5 px-3 pr-4 text-label text-fg-muted whitespace-nowrap">{formatDateTime(e.createdAt)}</td>
                  </tr>
                );
              }),
            ])}
          </tbody>
        </table>
        </div>
      </div>

      {filtered.length === 0 && <EmptyState>No activity matches your search.</EmptyState>}

      {hasMore && (
        <div className="flex flex-col items-center gap-1.5 pt-1">
          {loadError && <div className="text-label text-bad-fg">{loadError}</div>}
          <button
            type="button"
            disabled={loadingMore}
            onClick={async () => {
              setLoadingMore(true);
              setLoadError("");
              try {
                const last = entries[entries.length - 1];
                if (!last) return;
                const { rows, hasMore: more } = await loadOlderAuditEntriesAction(last.createdAt);
                setEntries((prev) => {
                  const existing = new Set(prev.map((e) => e.id));
                  return [...prev, ...rows.filter((r) => !existing.has(r.id))];
                });
                setHasMore(more);
              } catch {
                setLoadError("Couldn't load older events. Try again.");
              } finally {
                setLoadingMore(false);
              }
            }}
            className="text-body font-semibold px-5 py-2.5 rounded-full border border-line bg-card text-link hover:bg-sunken transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loadingMore ? "Loading…" : "Load older events"}
          </button>
        </div>
      )}
    </div>
  );
}
