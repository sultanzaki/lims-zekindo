import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { prisma } from "@/lib/db";
import { canTriageRequests } from "@/lib/roles";
import { formatDateTime } from "@/lib/format";
import { OPEN_REQUEST_STATUSES, REQUEST_STATUS_STYLE } from "@/lib/test-requests";
import BackHeader from "@/components/BackHeader";
import Sidebar from "@/components/Sidebar";
import SectionLabel from "@/components/ui/SectionLabel";
import LinkButton from "@/components/ui/LinkButton";
import CopyLinkButton from "@/components/CopyLinkButton";
import { TriageForm } from "@/components/RequestForms";
import type { Metadata } from "next";
import type { TestRequest } from "@prisma/client";

export const metadata: Metadata = { title: "Test Requests" };

export default async function RequestsPage() {
  const user = await requirePageUser();
  if (!canTriageRequests(user.accessRole)) redirect("/dashboard");

  const [open, closed, unread] = await Promise.all([
    prisma.testRequest.findMany({ where: { status: { in: OPEN_REQUEST_STATUSES } }, orderBy: { createdAt: "asc" }, take: 100 }),
    prisma.testRequest.findMany({ where: { status: { notIn: OPEN_REQUEST_STATUSES } }, orderBy: { handledAt: "desc" }, take: 30 }),
    getUnreadCount(user.id),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <Sidebar role={user.accessRole} userName={user.name} unreadCount={unread} />
      <BackHeader title="Test Requests" backHref="/dashboard" />
      <div className="px-5 md:px-8 py-4 pb-28 md:pb-10 flex flex-col gap-3.5 md:max-w-[760px] md:w-full">
        <div className="bg-white border border-border rounded-2xl shadow-card px-4 py-3 flex items-center justify-between gap-3">
          <div className="text-xs text-muted">Share the public form: anyone with the link can send a request.</div>
          <CopyLinkButton path="/request" />
        </div>

        <SectionLabel className="px-1">Waiting ({open.length})</SectionLabel>
        {open.length === 0 && <p className="text-sm text-muted px-1">No requests are waiting.</p>}
        {open.map((r) => (
          <RequestCard key={r.id} request={r}>
            <TriageForm requestId={r.id} />
            <LinkButton href={`/samples/new?requestId=${r.id}`} size="sm" variant="success">
              Accept and log sample
            </LinkButton>
          </RequestCard>
        ))}

        {closed.length > 0 && <SectionLabel className="px-1 mt-3">Recently handled</SectionLabel>}
        {closed.map((r) => (
          <RequestCard key={r.id} request={r}>
            <div className="text-xs text-muted">
              {r.status === "Accepted" ? "Accepted" : "Declined"} by {r.handledBy ?? "staff"}
            </div>
            {r.sampleId && (
              <LinkButton href={`/samples/${r.sampleId}`} size="sm" variant="secondary">
                Open {r.sampleId}
              </LinkButton>
            )}
          </RequestCard>
        ))}
      </div>
    </div>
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
    <div className="bg-white border border-border rounded-2xl shadow-card p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] text-faint font-semibold uppercase tracking-wide">
            {r.code} · {formatDateTime(r.createdAt)}
            {r.priority === "Urgent" && <span className="text-danger"> · Urgent</span>}
          </div>
          <div className="text-sm font-semibold text-text break-words">{r.sampleName}</div>
          <div className="text-xs text-muted break-words">{[r.name, r.email, r.phone, r.businessUnit].filter(Boolean).join(" · ")}</div>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap" style={{ background: status.bg, color: status.color }}>
          {status.label}
        </span>
      </div>
      {rows.map(
        ([label, value]) =>
          value && (
            <div key={label}>
              <div className="text-[11px] text-faint font-semibold uppercase tracking-wide">{label}</div>
              <p className="text-sm text-text whitespace-pre-wrap break-words">{value}</p>
            </div>
          )
      )}
      {children}
    </div>
  );
}
