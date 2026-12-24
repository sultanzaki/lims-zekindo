import { Suspense } from "react";
import { RequestInsights } from "@/components/insights/lists";
import Link from "next/link";
import EmptyState from "@/components/ui/EmptyState";
import StatChip from "@/components/ui/StatChip";
import Page, { Panel, Stats } from "@/components/ui/Page";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canTriageRequests } from "@/lib/roles";
import { formatDateTime } from "@/lib/format";
import { OPEN_REQUEST_STATUSES, REQUEST_STATUS_STYLE } from "@/lib/test-requests";
import LinkButton from "@/components/ui/LinkButton";
import CopyLinkButton from "@/components/CopyLinkButton";
import { TriageForm } from "@/components/RequestForms";
import type { Metadata } from "next";
import type { TestRequest } from "@prisma/client";

export const metadata: Metadata = { title: "Test Requests" };

export default async function RequestsPage() {
  const user = await requirePageUser();
  if (!canTriageRequests(user.accessRole)) redirect("/dashboard");

  const [open, closed] = await Promise.all([
    prisma.testRequest.findMany({ where: { status: { in: OPEN_REQUEST_STATUSES } }, orderBy: { createdAt: "asc" }, take: 100 }),
    prisma.testRequest.findMany({ where: { status: { notIn: OPEN_REQUEST_STATUSES } }, orderBy: { handledAt: "desc" }, take: 30 }),
  ]);

  const waiting = open.filter((r) => r.status === "New").length;

  return (
    <Page
      title="Test Requests"
      subtitle="Requests sent through the public form"
      backHref="/dashboard"
      actions={
        <div className="flex items-center gap-3 bg-card border border-line rounded-control px-3.5 h-[38px]">
          <span className="text-label text-fg-muted">Public form</span>
          <CopyLinkButton path="/request" />
        </div>
      }
    >
      <Stats>
        <StatChip label="Waiting for review" value={waiting} dotColor="var(--color-brand-500)" />
        <StatChip label="Waiting for requestor" value={open.length - waiting} dotColor="var(--color-warn-accent)" />
        <StatChip label="Accepted" value={closed.filter((r) => r.status === "Accepted").length} dotColor="var(--color-ok-solid)" />
        <StatChip label="Declined" value={closed.filter((r) => r.status === "Rejected").length} dotColor="var(--color-bad-solid)" />
      </Stats>

      <Suspense fallback={null}>
        <RequestInsights />
      </Suspense>
      {open.length === 0 && (
        <Panel>
          <EmptyState>No requests are waiting.</EmptyState>
        </Panel>
      )}
      <div className="grid gap-3.5 xl:grid-cols-2 xl:items-start">
        {open.map((r) => (
          <RequestCard key={r.id} request={r}>
            <TriageForm requestId={r.id} />
            <LinkButton href={`/samples/new?requestId=${r.id}`} size="sm" variant="success">
              Accept and log sample
            </LinkButton>
          </RequestCard>
        ))}
      </div>

      {closed.length > 0 && (
        <Panel title="Recently handled">
          {closed.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 border-t border-line-soft text-body">
              <span className="font-mono-data text-label text-fg-muted w-24">{r.code}</span>
              <span className="font-semibold text-fg flex-1 min-w-40 break-words">{r.sampleName}</span>
              <span className="text-fg-muted">{r.name}</span>
              <span className={`text-caption font-semibold ${r.status === "Accepted" ? "text-ok-fg" : "text-bad-fg"}`}>
                {r.status === "Accepted" ? "Accepted" : "Declined"} by {r.handledBy ?? "staff"}
              </span>
              {r.sampleId && <Link href={`/samples/${r.sampleId}`} className="text-label font-semibold text-link">Open {r.sampleId}</Link>}
            </div>
          ))}
        </Panel>
      )}
    </Page>
  );
}

function RequestCard({ request: r, children }: { request: TestRequest; children: React.ReactNode }) {
  const status = REQUEST_STATUS_STYLE[r.status] ?? REQUEST_STATUS_STYLE.New;
  const rows: [string, string | null][] = [
    ["Description", r.description],
    ["Tests needed", r.testsWanted],
    ["You asked", r.reviewNote],
    ["Their answer", r.reply],
  ];
  return (
    <div className="bg-card border border-line rounded-card shadow-raise p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-caption text-fg-muted font-semibold uppercase tracking-wide">
            {r.code} · {formatDateTime(r.createdAt)}
            {r.priority === "Urgent" && <span className="text-bad-fg"> · Urgent</span>}
          </div>
          <div className="text-body font-semibold text-fg break-words">{r.sampleName}</div>
          <div className="text-label text-fg-muted break-words">{[r.name, r.email, r.phone, r.businessUnit].filter(Boolean).join(" · ")}</div>
        </div>
        <span className="text-caption font-semibold px-2.5 py-1 rounded-full whitespace-nowrap" style={{ background: status.bg, color: status.color }}>
          {status.label}
        </span>
      </div>
      {rows.map(
        ([label, value]) =>
          value && (
            <div key={label}>
              <div className="text-caption text-fg-muted font-semibold uppercase tracking-wide">{label}</div>
              <p className="text-body text-fg whitespace-pre-wrap break-words">{value}</p>
            </div>
          )
      )}
      {children}
    </div>
  );
}
