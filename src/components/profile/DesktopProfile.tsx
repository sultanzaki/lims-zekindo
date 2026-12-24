import Link from "next/link";
import {
  Bell, Briefcase, Building2, CalendarDays, ClipboardCheck, FlaskConical, FolderOpen, IdCard, KeyRound,
  LogOut, Mail, Package, ShieldAlert, ShieldCheck, TriangleAlert, Users, Wrench, type LucideIcon,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { signOutAction } from "@/lib/actions/auth";
import { formatDate, relativeTime } from "@/lib/format";
import { jakartaDayKey } from "@/lib/tz";
import { canReviewAsSupervisor } from "@/lib/roles";
import StatusBadge from "@/components/StatusBadge";

const DAY = 24 * 60 * 60 * 1000;
const DAYS = 14;

// Audit actions written as sentences. Anything new falls back to "Project closed".
const SENTENCES: Record<string, string> = {
  "sample.created": "Logged a sample",
  "sample.edited": "Edited a sample",
  "sample.supervisor_approved": "Endorsed a result",
  "sample.supervisor_rejected": "Rejected a result at review",
  "sample.qa_approved": "Approved a result for release",
  "sample.qa_rejected": "Rejected a result at QA",
  "sample.retest_created": "Created a retest",
  "sample.disposed": "Disposed of a sample",
  "sample.storage_updated": "Updated a storage location",
  "test.result_submitted": "Submitted a result",
  "test.result_corrected": "Corrected a result",
  "test.worksheet_saved": "Saved a worksheet",
  "project.created": "Created a project",
  "project.sample_added": "Added a sample to a project",
  "request.accepted": "Accepted a test request",
  "sds.imported": "Imported SDS data",
  "sds.file_attached": "Attached an SDS file",
  "project.closed": "Closed a project",
  "project.updated": "Updated a project",
  "sds.created": "Added a safety data sheet",
  "sds.updated": "Updated a safety data sheet",
  "user.created": "Created a user account",
};

const ICONS: Record<string, LucideIcon> = {
  sample: FlaskConical, test: ClipboardCheck, project: FolderOpen, sds: ShieldAlert, equipment: Wrench,
  reagent: Package, user: Users, deviation: TriangleAlert, request: Mail, catalog: Package,
};

function sentence(action: string) {
  if (SENTENCES[action]) return SENTENCES[action];
  const [subject, verb = ""] = action.split(".");
  const text = `${subject} ${verb}`.replaceAll("_", " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const card = "bg-card border border-line rounded-card shadow-raise";

function Blank({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <span className="w-10 h-10 rounded-full bg-page grid place-items-center text-fg-muted"><Icon size={18} /></span>
      <p className="text-label text-fg-muted max-w-56">{children}</p>
    </div>
  );
}

export default async function DesktopProfile({
  user,
  roleLabel,
}: {
  user: { id: string; name: string; initials: string; email: string; employeeId: string; role: string; section: string; accessRole: string; createdAt: Date; emailNotifications: boolean };
  roleLabel: string;
}) {
  const since = new Date(new Date().getTime() - (DAYS - 1) * DAY);
  const [recent, fortnight, tests, submitted, endorsed, deviations] = await Promise.all([
    prisma.auditLog.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 7 }),
    prisma.auditLog.findMany({ where: { userId: user.id, createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.test.findMany({ where: { submittedById: user.id }, take: 5, orderBy: { sample: { receivedDate: "desc" } }, include: { sample: { select: { id: true, name: true, status: true } } } }),
    prisma.test.count({ where: { submittedById: user.id } }),
    prisma.auditLog.count({ where: { userId: user.id, action: { in: ["sample.supervisor_approved", "sample.qa_approved"] } } }),
    prisma.deviation.findMany({ where: { assigneeId: user.id, status: { not: "Closed" } }, take: 5, orderBy: { openedAt: "asc" }, include: { sample: { select: { id: true, type: true } } } }),
  ]);

  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = new Date(since.getTime() + i * DAY);
    const key = jakartaDayKey(date);
    return { key, date, count: fortnight.filter((a) => jakartaDayKey(a.createdAt) === key).length };
  });
  const busiest = Math.max(1, ...days.map((d) => d.count));
  const signs = canReviewAsSupervisor(user.accessRole) || user.accessRole === "QA_MANAGER";

  const figures = [
    { label: "Results submitted", value: submitted },
    ...(signs ? [{ label: "Results signed", value: endorsed }] : []),
    { label: "Open deviations", value: deviations.length },
    { label: `Actions, ${DAYS} days`, value: fortnight.length },
  ];

  const details: [LucideIcon, string, string][] = [
    [Mail, "Email", user.email],
    [IdCard, "Employee ID", user.employeeId],
    [Briefcase, "Job title", user.role],
    [Building2, "Section", user.section],
    [ShieldCheck, "Access", roleLabel],
    [CalendarDays, "Joined", formatDate(user.createdAt)],
  ];

  const actions: [string, LucideIcon, string, string][] = [
    ["/profile/change-password", KeyRound, "Change password", "Also your electronic signature"],
    ["/profile/notifications", Bell, "Email notifications", user.emailNotifications ? "On" : "Off"],
  ];

  return (
    <div className="hidden md:flex w-full max-w-[1680px] mx-auto px-9 pt-7 pb-10 flex-col gap-5">
      {/* The header row also keeps the floating alerts button clear of the cards. */}
      <header className="pr-12">
        <h1 className="text-title font-bold text-fg tracking-tight">Profile</h1>
        <p className="text-body text-fg-muted mt-0.5">Your account and your work</p>
      </header>
      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
      <aside className="flex flex-col gap-4">
        <div className={`${card} p-6 flex flex-col items-center text-center`}>
          <div className="w-24 h-24 rounded-full grid place-items-center text-display font-bold text-action-fg bg-[linear-gradient(135deg,var(--color-brand-500),var(--color-brand-700))] ring-8 ring-brand-100">
            {user.initials}
          </div>
          <h2 className="mt-5 text-title font-bold text-fg break-words">{user.name}</h2>
          <p className="text-body text-fg-muted">{user.role}</p>
          <span className="mt-2.5 text-caption font-semibold px-3 py-1 rounded-full bg-brand-100 text-link">{roleLabel}</span>
          <dl className="w-full mt-5 pt-4 border-t border-line flex flex-col gap-3 text-left">
            {details.map(([Icon, label, value]) => (
              <div key={label} className="flex items-center gap-3 text-label">
                <Icon size={15} className="text-fg-muted shrink-0" aria-hidden />
                <dt className="sr-only">{label}</dt>
                <dd className="text-fg break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className={`${card} p-2`}>
          {actions.map(([href, Icon, label, hint]) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-control px-3 py-2.5 hover:bg-page transition-colors">
              <span className="w-8 h-8 rounded-control bg-page grid place-items-center text-link shrink-0"><Icon size={15} /></span>
              <span className="min-w-0">
                <span className="block text-body font-semibold text-fg">{label}</span>
                <span className="block text-caption text-fg-muted">{hint}</span>
              </span>
            </Link>
          ))}
          <form action={signOutAction}>
            <button type="submit" className="w-full flex items-center gap-3 rounded-control px-3 py-2.5 hover:bg-bad-bg transition-colors cursor-pointer text-left">
              <span className="w-8 h-8 rounded-control bg-bad-bg grid place-items-center text-bad-fg shrink-0"><LogOut size={15} /></span>
              <span className="text-body font-semibold text-bad-fg">Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      <div className="flex flex-col gap-4 min-w-0">
        <section className={card}>
          <div className="flex divide-x divide-line-soft">
            {figures.map((f) => (
              <div key={f.label} className="flex-1 px-6 py-5">
                <div className="text-display leading-8 font-semibold text-fg tabular-nums">{f.value}</div>
                <div className="text-label text-fg-muted mt-1">{f.label}</div>
              </div>
            ))}
          </div>
          <div className="border-t border-line-soft px-6 py-4">
            <div className="text-label font-semibold text-fg mb-3">Your activity over the last {DAYS} days</div>
            <div className="flex items-end gap-1.5 h-20">
              {days.map((d) => (
                <div key={d.key} title={`${formatDate(d.date)}: ${d.count} action${d.count === 1 ? "" : "s"}`} className="flex-1 h-full flex items-end rounded-md bg-page">
                  <div className="w-full rounded-md bg-action" style={{ height: `${(d.count / busiest) * 100}%` }} />
                </div>
              ))}
            </div>
            <div className="flex justify-between text-caption text-fg-muted mt-1.5">
              <span>{formatDate(days[0].date)}</span>
              <span>Today</span>
            </div>
          </div>
        </section>

        <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
          <section className={`${card} p-5`}>
            <h2 className="text-body font-semibold text-fg mb-4">Recent activity</h2>
            {recent.length === 0 && <Blank icon={CalendarDays}>Your actions will appear here.</Blank>}
            <ol className="relative">
              {recent.map((a, i) => {
                const Icon = ICONS[a.action.split(".")[0]] ?? ClipboardCheck;
                return (
                  <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < recent.length - 1 && <span aria-hidden className="absolute left-[15px] top-8 bottom-0 w-px bg-line" />}
                    <span className="w-8 h-8 rounded-full bg-brand-100 text-link grid place-items-center shrink-0"><Icon size={14} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-medium text-fg">{sentence(a.action)}</span>
                      <span className="block text-caption text-fg-muted truncate">
                        {a.entityType === "Sample" ? `${a.entityId} · ` : ""}{relativeTime(a.createdAt)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="flex flex-col gap-4 min-w-0">
            <section className={`${card} p-5`}>
              <h2 className="text-body font-semibold text-fg mb-2">Results you submitted</h2>
              {tests.length === 0 && <Blank icon={FlaskConical}>Results you submit are listed here.</Blank>}
              {tests.map((t) => (
                <Link key={t.id} href={`/samples/${t.sample.id}`} className="flex items-center justify-between gap-3 py-2.5 border-t border-line-soft first-of-type:border-t-0">
                  <span className="min-w-0">
                    <span className="block text-body font-semibold text-fg truncate">{t.name}</span>
                    <span className="block text-caption text-fg-muted truncate">{t.sample.id} · {t.sample.name}</span>
                  </span>
                  <StatusBadge status={t.sample.status} />
                </Link>
              ))}
            </section>
            <section className={`${card} p-5`}>
              <h2 className="text-body font-semibold text-fg mb-2">Deviations assigned to you</h2>
              {deviations.length === 0 && <Blank icon={ShieldCheck}>No open deviations are assigned to you.</Blank>}
              {deviations.map((d) => (
                <Link key={d.id} href="/deviations" className="flex items-center justify-between gap-3 py-2.5 border-t border-line-soft first-of-type:border-t-0">
                  <span className="min-w-0">
                    <span className="block text-body font-semibold text-fg">{d.sample.id}</span>
                    <span className="block text-caption text-fg-muted truncate">{d.sample.type}</span>
                  </span>
                  <span className="text-caption font-semibold text-fg-muted whitespace-nowrap">{d.dueDate ? `Due ${formatDate(d.dueDate)}` : d.status}</span>
                </Link>
              ))}
            </section>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
