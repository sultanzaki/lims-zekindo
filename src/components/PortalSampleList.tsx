"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { clientStageLabel, clientStageColors } from "@/lib/publicStage";

type SampleRow = {
  id: string;
  name: string | null;
  type: string;
  status: string;
  receivedDate: Date;
};

type Bucket = "All" | "Active" | "Completed" | "Attention";

function bucketOf(status: string): Exclude<Bucket, "All"> {
  if (status === "Complete") return "Completed";
  if (status === "Rejected") return "Attention";
  return "Active";
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-fg-muted)" strokeWidth="2" className="shrink-0">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.35-4.35" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-ink-400)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export default function PortalSampleList({ token, samples }: { token: string; samples: SampleRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Bucket>("All");

  const counts = useMemo(() => {
    const c = { Active: 0, Completed: 0, Attention: 0 };
    for (const s of samples) c[bucketOf(s.status)]++;
    return c;
  }, [samples]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return samples.filter((s) => {
      if (filter !== "All" && bucketOf(s.status) !== filter) return false;
      if (!q) return true;
      return s.id.toLowerCase().includes(q) || (s.name ?? "").toLowerCase().includes(q) || s.type.toLowerCase().includes(q);
    });
  }, [samples, query, filter]);

  const tiles: { key: Bucket; label: string; count: number; color: string }[] = [
    { key: "Active", label: "In Progress", count: counts.Active, color: "var(--color-brand-700)" },
    { key: "Completed", label: "Completed", count: counts.Completed, color: "var(--color-ok-fg)" },
    { key: "Attention", label: "Needs Attention", count: counts.Attention, color: "var(--color-bad-fg)" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex bg-card border border-line rounded-card overflow-hidden">
        {tiles.map((t, i) => {
          const active = filter === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(active ? "All" : t.key)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-3 px-1.5 transition-colors cursor-pointer ${i > 0 ? "border-l border-line" : ""}`}
              style={{ borderBottom: active ? `2px solid ${t.color}` : "2px solid transparent" }}
            >
              <span className="text-title font-bold font-mono-data" style={{ color: active ? t.color : "var(--color-fg)" }}>
                {t.count}
              </span>
              <span className="text-caption font-semibold text-center leading-tight text-fg-muted">{t.label}</span>
            </button>
          );
        })}
      </div>

      {samples.length > 4 && (
        <div className="flex items-center gap-2 bg-card border border-line rounded-control px-3.5 py-2.5">
          <SearchIcon />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ID or name…"
            className="border-none bg-transparent text-body text-fg flex-1 outline-none placeholder:text-ink-400 min-w-0"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-card border border-line rounded-card p-6 text-body text-fg-muted text-center">
          {samples.length === 0 ? "No samples have been logged for this business unit yet." : "No samples match your search."}
        </div>
      ) : (
        <div className="bg-card border border-line rounded-card overflow-hidden">
          {filtered.map((s) => {
            const badge = clientStageColors(s.status);
            return (
              <Link
                key={s.id}
                href={`/portal/${token}/samples/${s.id}`}
                className="border-b border-line-soft last:border-b-0 px-4 py-3.5 flex items-center justify-between gap-3 transition-colors hover:bg-page active:bg-page"
              >
                <div className="min-w-0">
                  <div className="text-label font-semibold text-fg-muted font-mono-data tracking-tight">{s.id}</div>
                  <div className="text-body font-bold text-fg mt-0.5 truncate">{s.name || s.type}</div>
                  <div className="text-caption text-fg-muted mt-0.5">Received {formatDate(s.receivedDate)}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="flex items-center gap-1.5 text-caption font-semibold whitespace-nowrap" style={{ color: badge.color }}>
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: badge.color }} />
                    {clientStageLabel(s.status)}
                  </span>
                  <ChevronRightIcon />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
