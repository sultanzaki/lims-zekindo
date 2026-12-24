import { Suspense } from "react";
import { DeviationInsights } from "@/components/insights/lists";
import StatChip from "@/components/ui/StatChip";
import Page, { Panel, Stats } from "@/components/ui/Page";
import Link from "next/link";
import { requirePageRole } from "@/lib/auth";
import { canReviewAsSupervisor } from "@/lib/roles";
import { prisma } from "@/lib/db";
import { formatDateTime, formatDate } from "@/lib/format";
import DeviationForm from "@/components/DeviationForm";
import DeviationsExportBar from "@/components/DeviationsExportBar";
import EmptyState from "@/components/ui/EmptyState";
import type { Metadata } from "next";

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  Open: { bg: "var(--color-bad-bg)", color: "var(--color-bad-fg)" },
  Investigating: { bg: "var(--color-warn-bg)", color: "var(--color-warn-fg)" },
  Closed: { bg: "var(--color-ok-bg)", color: "var(--color-ok-fg)" },
};

const SEVERITY_STYLE: Record<string, { bg: string; color: string }> = {
  Minor: { bg: "var(--color-sunken)", color: "var(--color-fg-secondary)" },
  Major: { bg: "var(--color-warn-bg)", color: "var(--color-warn-fg)" },
  Critical: { bg: "var(--color-bad-bg)", color: "var(--color-bad-fg)" },
};

const SEVERITIES = ["Minor", "Major", "Critical"];

export const metadata: Metadata = { title: "Deviations" };

export default async function DeviationsPage({
  searchParams,
}: {
  searchParams: Promise<{ severity?: string }>;
}) {
  await requirePageRole(canReviewAsSupervisor);
  const { severity } = await searchParams;
  const severityFilter = severity && SEVERITIES.includes(severity) ? severity : null;

  const [deviations, assignableUsers] = await Promise.all([
    prisma.deviation.findMany({
      where: severityFilter ? { severity: severityFilter } : {},
      orderBy: { openedAt: "desc" },
      take: 50,
      include: { sample: { select: { id: true, type: true } }, assignee: { select: { name: true } } },
    }),
    prisma.user.findMany({
      where: { active: true, OR: [{ accessRole: "SUPERVISOR" }, { accessRole: "QA_MANAGER" }, { accessRole: "ADMIN" }] },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  const nowMs = new Date().getTime();
  const exportRows = deviations.map((d) => ({
    sampleId: d.sample.id,
    status: d.status,
    severity: d.severity ?? "",
    description: d.description,
    assigneeName: d.assignee?.name ?? "",
    dueDate: d.dueDate ? formatDate(d.dueDate) : "",
    openedAt: formatDateTime(d.openedAt),
  }));

  const count = (status: string) => deviations.filter((d) => d.status === status).length;
  const overdueCount = deviations.filter((d) => d.status !== "Closed" && d.dueDate && d.dueDate.getTime() < nowMs).length;

  return (
    <Page
      title="Deviations"
      subtitle="Rejected results, root causes and corrective actions"
      backHref="/profile"
      actions={
        <>
          <form className="no-print flex items-center gap-2" method="get">
            <span className="text-label text-fg-muted">Severity:</span>
            <select name="severity" defaultValue={severityFilter ?? ""} className="text-label px-2.5 py-1.5 border border-line rounded-full bg-card text-fg">
              <option value="">All</option>
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button type="submit" className="text-label font-semibold text-link px-2.5 py-1.5 rounded-full border border-brand-200 bg-brand-100 cursor-pointer">
              Apply
            </button>
          </form>
          <DeviationsExportBar rows={exportRows} />
        </>
      }
    >
        <Stats>
          <StatChip label="Open" value={count("Open")} dotColor="var(--color-bad-solid)" />
          <StatChip label="Investigating" value={count("Investigating")} dotColor="var(--color-warn-accent)" />
          <StatChip label="Closed" value={count("Closed")} dotColor="var(--color-ok-solid)" />
          <StatChip label="Past due" value={overdueCount} tone={overdueCount > 0 ? "danger" : "default"} />
        </Stats>

        <Suspense fallback={null}>
          <DeviationInsights />
        </Suspense>

        <div className="flex flex-col gap-3 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-3.5 md:items-start">
          {deviations.map((d) => {
            const style = STATUS_STYLE[d.status] ?? STATUS_STYLE.Open;
            const overdue = d.status !== "Closed" && d.dueDate && d.dueDate.getTime() < nowMs;
            return (
              <div key={d.id} className="bg-card border border-line rounded-card md:rounded-card shadow-raise p-4">
                <div className="flex items-center justify-between gap-2.5 mb-1.5">
                  <Link href={`/samples/${d.sample.id}`} className="text-body font-semibold text-link font-mono-data">
                    {d.sample.id}
                  </Link>
                  <div className="flex items-center gap-1.5">
                    {d.severity && (
                      <span
                        className="text-caption font-semibold px-2.5 py-1 rounded-full whitespace-nowrap shrink-0"
                        style={{ background: SEVERITY_STYLE[d.severity].bg, color: SEVERITY_STYLE[d.severity].color }}
                      >
                        {d.severity}
                      </span>
                    )}
                    <span
                      className="text-caption font-semibold px-2.5 py-1 rounded-full whitespace-nowrap shrink-0"
                      style={{ background: style.bg, color: style.color }}
                    >
                      {d.status}
                    </span>
                  </div>
                </div>
                <div className="text-body text-fg mb-1 leading-snug">{d.description}</div>
                <div className="text-label text-fg-muted mb-1">
                  Opened {formatDateTime(d.openedAt)}
                  {d.assignee && ` · Assigned to ${d.assignee.name}`}
                  {d.dueDate && (
                    <span style={overdue ? { color: "var(--color-bad-fg)", fontWeight: 600 } : undefined}>
                      {" "}· Due {formatDate(d.dueDate)}{overdue ? " (overdue)" : ""}
                    </span>
                  )}
                </div>
                {d.status === "Closed" ? (
                  <div className="text-label text-fg-muted mt-1.5 pt-1.5 border-t border-line-soft">
                    {d.rootCause && <div><strong className="text-fg">Root cause:</strong> {d.rootCause}</div>}
                    {d.capa && <div><strong className="text-fg">CAPA:</strong> {d.capa}</div>}
                  </div>
                ) : (
                  <DeviationForm
                    deviationId={d.id}
                    rootCause={d.rootCause}
                    capa={d.capa}
                    assigneeId={d.assigneeId}
                    dueDate={d.dueDate ? d.dueDate.toISOString().slice(0, 10) : null}
                    severity={d.severity}
                    assignableUsers={assignableUsers}
                  />
                )}
              </div>
            );
          })}
          {deviations.length === 0 && (
            <Panel className="md:col-span-2 xl:col-span-3">
              <EmptyState>No deviations logged.</EmptyState>
            </Panel>
          )}
        </div>
    </Page>
  );
}
