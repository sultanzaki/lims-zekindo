"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { dayKeyToDate, addDays, monthParam, utcDayKey, type CalendarSample } from "@/lib/calendar";
import { formatDateTime } from "@/lib/format";
import EmptyState from "@/components/ui/EmptyState";

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTH_LABEL = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const DAY_HEADER_LABEL = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });

export default function CalendarClient({
  byDay,
  initialMonthKey,
  initialSelectedDay,
  todayKey,
}: {
  byDay: Record<string, CalendarSample[]>;
  initialMonthKey: string;
  initialSelectedDay: string;
  todayKey: string;
}) {
  const [monthKey, setMonthKey] = useState(initialMonthKey);
  const [selectedDay, setSelectedDay] = useState(initialSelectedDay);

  const { monthStart, prevMonthKey, nextMonthKey, cells } = useMemo(() => {
    const [year, month] = monthKey.split("-").map(Number);
    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const monthEndExclusive = new Date(Date.UTC(year, month, 1));
    const prevMonth = new Date(Date.UTC(year, month - 2, 1));
    const nextMonth = new Date(Date.UTC(year, month, 1));

    // Leading blanks so the 1st lands in the correct weekday column (Sun-first).
    const leadingBlanks = monthStart.getUTCDay();
    const totalDays = Math.round((monthEndExclusive.getTime() - monthStart.getTime()) / (24 * 60 * 60 * 1000));
    const cells: (string | null)[] = [
      ...Array.from({ length: leadingBlanks }, () => null),
      ...Array.from({ length: totalDays }, (_, i) => utcDayKey(addDays(monthStart, i))),
    ];

    return {
      monthStart,
      prevMonthKey: monthParam(prevMonth.toISOString()),
      nextMonthKey: monthParam(nextMonth.toISOString()),
      cells,
    };
  }, [monthKey]);

  const selectedItems = byDay[selectedDay] ?? [];
  const selectedDate = dayKeyToDate(selectedDay);
  const dueThisMonth = cells.reduce((sum, key) => sum + (key ? byDay[key]?.length ?? 0 : 0), 0);

  function goToday() {
    setMonthKey(monthParam(todayKey));
    setSelectedDay(todayKey);
  }

  return (
    <>
      <div className="hidden md:block px-9 pt-7">
        <div className="text-title font-bold text-fg tracking-tight">TAT Calendar</div>
        <div className="text-body text-fg-muted mt-0.5">
          {MONTH_LABEL.format(monthStart)} &middot; {dueThisMonth} sample{dueThisMonth === 1 ? "" : "s"} due this month
        </div>
      </div>
      <div className="flex-1 px-5 md:px-9 pt-4.5 md:pt-5 pb-7 flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] md:gap-6 md:items-start md:max-w-[1680px] md:w-full md:mx-auto">
        <div className="bg-card border border-line rounded-card md:rounded-card shadow-raise p-4 md:p-5">
          <div className="flex items-center justify-between mb-3 md:mb-4">
            <button
              type="button"
              onClick={() => setMonthKey(prevMonthKey)}
              className="w-8 h-8 rounded-full bg-page flex items-center justify-center cursor-pointer"
              aria-label="Previous month"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-700)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <div className="text-heading font-bold text-fg tracking-tight">{MONTH_LABEL.format(monthStart)}</div>
            <button
              type="button"
              onClick={() => setMonthKey(nextMonthKey)}
              className="w-8 h-8 rounded-full bg-page flex items-center justify-center cursor-pointer"
              aria-label="Next month"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-700)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 md:gap-1.5 mb-1.5 md:mb-2">
            {WEEKDAY_LABELS.map((w, i) => (
              <div key={i} className="text-center text-caption md:text-caption font-semibold text-fg-muted py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 md:gap-1.5">
            {cells.map((key, i) => {
              if (!key) return <div key={`blank-${i}`} />;
              const items = byDay[key] ?? [];
              const hasOverdue = items.some((s) => s.overdue);
              const isSelected = key === selectedDay;
              const isToday = key === todayKey;
              const dotColor = hasOverdue ? "var(--color-bad-solid)" : items.length > 0 ? "var(--color-warn-accent)" : null;
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => setSelectedDay(key)}
                  className="aspect-square md:aspect-auto md:h-[88px] flex flex-col items-center justify-center md:items-start md:justify-between md:p-2.5 gap-0.5 rounded-control md:rounded-control relative cursor-pointer md:border md:border-line-soft"
                  style={{
                    background: isSelected ? "var(--color-brand-700)" : isToday ? "var(--color-brand-100)" : "transparent",
                  }}
                >
                  <span
                    className="text-label md:text-body font-semibold"
                    style={{ color: isSelected ? "var(--color-action-fg)" : "var(--color-fg)" }}
                  >
                    {Number(key.slice(8, 10))}
                  </span>
                  {dotColor && (
                    <>
                      <span className="md:hidden w-[5px] h-[5px] rounded-full" style={{ background: isSelected ? "var(--color-card)" : dotColor }} />
                      <span className="hidden md:inline text-caption font-semibold px-2 py-0.5 rounded-full" style={{ background: isSelected ? "var(--color-card)" : hasOverdue ? "var(--color-bad-bg)" : "var(--color-warn-bg)", color: hasOverdue ? "var(--color-bad-fg)" : "var(--color-warn-fg)" }}>
                        {items.length} due
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 mt-3 md:mt-4 pt-3 md:pt-4 border-t border-line-soft text-caption md:text-caption text-fg-muted">
            <span className="flex items-center gap-1">
              <span className="w-[7px] h-[7px] rounded-full bg-bad-solid inline-block" /> Overdue
            </span>
            <span className="flex items-center gap-1">
              <span className="w-[7px] h-[7px] rounded-full bg-warn-accent inline-block" /> Due
            </span>
            <button type="button" onClick={goToday} className="ml-auto font-semibold text-link cursor-pointer">
              Today
            </button>
          </div>
        </div>

        <div>
          <div className="text-body md:text-heading font-semibold text-fg mb-2.5 md:mb-3">
            {DAY_HEADER_LABEL.format(selectedDate)} {selectedDay === todayKey && <span className="text-link">· Today</span>}
          </div>
          <div className="flex flex-col gap-2 md:gap-2.5">
            {selectedItems.map((s) => (
              <Link
                key={s.id}
                href={`/samples/${s.id}`}
                className="bg-card border border-line rounded-card shadow-raise px-3.5 py-3 md:px-4 md:py-3.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-body font-semibold text-fg truncate">{s.name || s.id}</div>
                  <div className="text-label text-fg-muted mt-0.5">
                    {s.type} · {s.status}
                  </div>
                </div>
                <span
                  className="text-caption font-semibold px-2.5 py-1 rounded-full whitespace-nowrap shrink-0"
                  style={{
                    background: s.overdue ? "var(--color-bad-bg)" : "var(--color-warn-bg)",
                    color: s.overdue ? "var(--color-bad-fg)" : "var(--color-warn-fg)",
                  }}
                >
                  {s.overdue ? "Overdue" : formatDateTime(s.dueAt)}
                </span>
              </Link>
            ))}
            {selectedItems.length === 0 && <EmptyState>Nothing due this day.</EmptyState>}
          </div>
          <div className="hidden md:block mt-5 bg-card border border-line rounded-card shadow-raise p-5">
            <div className="text-body font-semibold text-fg mb-2">Oldest open samples</div>
            {Object.values(byDay)
              .flat()
              .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
              .slice(0, 8)
              .map((s) => (
                <Link key={s.id} href={`/samples/${s.id}`} className="flex items-center justify-between gap-3 py-2 border-t border-line-soft">
                  <span className="min-w-0">
                    <span className="block text-label font-semibold text-fg truncate">{s.name || s.id}</span>
                    <span className="block text-caption text-fg-muted">{s.id} · {s.status}</span>
                  </span>
                  <span className={`text-caption font-semibold whitespace-nowrap ${s.overdue ? "text-bad-fg" : "text-fg-muted"}`}>{formatDateTime(s.dueAt)}</span>
                </Link>
              ))}
            {Object.keys(byDay).length === 0 && <p className="text-label text-fg-muted py-2">No open samples.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
