import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getDashboardData, getUnreadCount } from "@/lib/data";
import { canReviewAsSupervisor, canManageInventoryAndCatalog } from "@/lib/roles";
import BottomNav from "@/components/BottomNav";
import AssistantWidget from "@/components/AssistantWidget";
import DashboardMobileHeader, { DashboardHeaderDesktop } from "@/components/DashboardMobileHeader";
import Card from "@/components/ui/Card";
import type { Metadata } from "next";

type QuickAction = { href: string; label: string; icon: React.ReactNode };

const ICON_NEW_SAMPLE = (
  <>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </>
);
const ICON_SCAN = (
  <>
    <path d="M4 8V5a1 1 0 011-1h3" />
    <path d="M20 8V5a1 1 0 00-1-1h-3" />
    <path d="M4 16v3a1 1 0 001 1h3" />
    <path d="M20 16v3a1 1 0 01-1 1h-3" />
    <path d="M4 12h16" />
  </>
);
const ICON_REAGENTS = (
  <>
    <path d="M4 7l8-4 8 4v10l-8 4-8-4z" />
    <path d="M4 7l8 4 8-4" />
    <path d="M12 11v10" />
  </>
);
const ICON_EQUIPMENT = (
  <>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8" />
    <path d="M12 16v4" />
    <path d="M7 11.5l3-3 2.5 2.5L17 7" />
  </>
);
const ICON_TASKS = (
  <>
    <rect x="8" y="2" width="8" height="4" rx="1" />
    <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" />
  </>
);
const ICON_DEVIATIONS = (
  <>
    <path d="M12 4.5L21 20H3z" />
    <path d="M12 10.5v4" />
    <path d="M12 17.4h.01" />
  </>
);
const ICON_ALERTS = (
  <>
    <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 01-3.46 0" />
  </>
);

function quickActionsFor(role: string): QuickAction[] {
  const actions: QuickAction[] = [
    { href: "/samples/new", label: "Log sample", icon: ICON_NEW_SAMPLE },
    { href: "/scan", label: "Scan label", icon: ICON_SCAN },
  ];
  if (canManageInventoryAndCatalog(role)) {
    actions.push({ href: "/inventory/reagents", label: "Lab Inventory", icon: ICON_REAGENTS });
    actions.push({ href: "/inventory/equipment", label: "Equipment", icon: ICON_EQUIPMENT });
  } else if (canReviewAsSupervisor(role)) {
    actions.push({ href: "/deviations", label: "Deviations", icon: ICON_DEVIATIONS });
    actions.push({ href: "/samples", label: "My tasks", icon: ICON_TASKS });
  } else {
    actions.push({ href: "/samples", label: "My tasks", icon: ICON_TASKS });
    actions.push({ href: "/notifications", label: "Alerts", icon: ICON_ALERTS });
  }
  return actions;
}

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePageUser();
  const [
    {
      pendingLogin,
      inTesting,
      awaitingReview,
      overdueCount,
      attentionItems,
      queueSamples,
      approvedLast7,
      rejectedLast7,
      passRate,
    },
    unread,
  ] = await Promise.all([getDashboardData(), getUnreadCount(user.id)]);

  const totalActive = pendingLogin + inTesting + awaitingReview;
  const pct = (n: number) => (totalActive > 0 ? `${(n / totalActive) * 100}%` : "0%");
  const quickActions = quickActionsFor(user.accessRole);

  return (
    <div className="min-h-screen flex flex-col bg-page md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <DashboardMobileHeader unreadCount={unread} userName={user.name} />
      <DashboardHeaderDesktop userName={user.name} />

      {/* ============ Desktop ============ */}
      <div className="hidden md:flex md:flex-1 md:flex-col md:px-9 md:pt-7 md:pb-9 md:gap-[22px] md:max-w-[1680px] md:w-full md:mx-auto">
        <div className="grid grid-cols-4 gap-3.5">
          <KpiCard dotColor="var(--color-ink-400)" label="Pending Login" value={pendingLogin} caption={`of ${totalActive} active samples`} />
          <KpiCard dotColor="var(--color-brand-500)" label="In Testing" value={inTesting} caption={`of ${totalActive} active samples`} />
          <KpiCard dotColor="var(--color-warn-accent)" label="Awaiting QA" value={awaitingReview} caption={`of ${totalActive} active samples`} />
          <KpiCard dotColor="var(--color-bad-solid)" label="Overdue" value={overdueCount} caption="needs attention today" danger />
        </div>

        <div className="grid grid-cols-[1.85fr_1fr] gap-[22px] items-start">
          <div className="flex flex-col gap-[22px] min-w-0">
            {attentionItems.length > 0 && (
              <div>
                <div className="flex items-baseline justify-between mb-2.5">
                  <span className="text-body font-semibold text-fg">Needs attention</span>
                  <Link href="/samples" className="text-label font-semibold text-link">
                    View all
                  </Link>
                </div>
                <div className="flex flex-col gap-2">
                  {attentionItems.map((a) => {
                    const rejected = a.tag === "REJECTED";
                    const iconBg = rejected ? "var(--color-bad-bg)" : "var(--color-warn-bg)";
                    const iconColor = rejected ? "var(--color-bad-solid)" : "var(--color-warn-fg)";
                    const textColor = rejected ? "var(--color-bad-solid)" : "var(--color-warn-fg)";
                    return (
                      <Link
                        key={`${a.tag}-${a.id}`}
                        href={`/samples/${a.id}`}
                        className="bg-card border border-line rounded-card shadow-raise px-4 py-3.5 flex items-center gap-3"
                      >
                        <div className="w-9 h-9 rounded-control flex items-center justify-center shrink-0" style={{ background: iconBg }}>
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            {rejected ? (
                              <>
                                <path d="M12 4.5L21 20H3z" />
                                <path d="M12 10.5v4" />
                                <path d="M12 17.4h.01" />
                              </>
                            ) : (
                              <>
                                <circle cx="12" cy="12" r="9" />
                                <path d="M12 7v5l3 2" />
                              </>
                            )}
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-caption font-bold tracking-wide uppercase" style={{ color: textColor }}>
                            {a.tag === "REJECTED" ? "Rejected" : "Overdue"}
                          </div>
                          <div className="text-body font-semibold text-fg leading-snug mt-px truncate">{a.title}</div>
                          <div className="text-label text-fg-muted mt-px truncate">{a.body}</div>
                        </div>
                        <svg width="7" height="12" viewBox="0 0 8 14" className="shrink-0">
                          <path d="M1 1l6 6-6 6" stroke="var(--color-line-strong)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-baseline justify-between mb-2.5">
                <span className="text-body font-semibold text-fg">My queue</span>
                <Link href="/samples" className="text-label font-semibold text-link">
                  See all
                </Link>
              </div>
              <div className="bg-card border border-line rounded-card shadow-raise overflow-hidden">
                <div className="grid grid-cols-[110px_1fr_110px_90px] gap-2 px-4 py-2.5 bg-page border-b border-line-soft">
                  <span className="text-caption font-bold tracking-wider text-fg-muted uppercase">Sample</span>
                  <span className="text-caption font-bold tracking-wider text-fg-muted uppercase">Type / source</span>
                  <span className="text-caption font-bold tracking-wider text-fg-muted uppercase">Due</span>
                  <span className="text-caption font-bold tracking-wider text-fg-muted uppercase">Status</span>
                </div>
                {queueSamples.map((s, i) => (
                  <Link
                    key={s.id}
                    href={`/samples/${s.id}`}
                    className={`grid grid-cols-[110px_1fr_110px_90px] gap-2 items-center px-4 py-2.5 hover:bg-sunken transition-colors ${
                      i < queueSamples.length - 1 ? "border-b border-line-soft" : ""
                    }`}
                  >
                    <span className="text-label font-semibold font-mono-data flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: s.dotColor }} />
                      {s.id}
                    </span>
                    <span className="text-label text-fg-secondary truncate">
                      {s.type} &middot; {s.source}
                    </span>
                    <span className="text-caption font-semibold" style={{ color: s.dueColor }}>
                      {s.dueLabel}
                    </span>
                    <span className="text-caption text-fg-muted">{s.statusShort}</span>
                  </Link>
                ))}
                {queueSamples.length === 0 && (
                  <div className="px-4 py-6 text-center text-label text-fg-muted">No open samples right now.</div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-[22px] min-w-0">
            <div>
              <div className="text-body font-semibold text-fg mb-2.5">Quick actions</div>
              <div className="bg-card border border-line rounded-card shadow-raise p-1.5">
                {quickActions.map((a) => (
                  <Link
                    key={a.href + a.label}
                    href={a.href}
                    className="flex items-center gap-2.5 px-2.5 py-2.5 rounded-control hover:bg-sunken transition-colors"
                  >
                    <div className="w-8 h-8 rounded-control bg-brand-100 flex items-center justify-center shrink-0">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-500)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        {a.icon}
                      </svg>
                    </div>
                    <span className="text-body font-semibold text-fg">{a.label}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2.5">
                <span className="text-body font-semibold text-fg">Today&apos;s workload</span>
                <span className="text-label text-fg-muted">{totalActive} active</span>
              </div>
              <div className="bg-card border border-line rounded-card shadow-raise p-4">
                <div className="flex h-2 rounded-full overflow-hidden bg-sunken">
                  <div style={{ width: pct(pendingLogin), background: "var(--color-ink-400)" }} />
                  <div style={{ width: pct(inTesting), background: "var(--color-brand-500)" }} />
                  <div style={{ width: pct(awaitingReview), background: "var(--color-warn-accent)" }} />
                </div>
                <div className="flex flex-col gap-2.5 mt-3.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-label text-fg-secondary">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "var(--color-ink-400)" }} />
                      Pending login
                    </span>
                    <span className="text-label font-semibold font-mono-data">{pendingLogin}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-label text-fg-secondary">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "var(--color-brand-500)" }} />
                      In testing
                    </span>
                    <span className="text-label font-semibold font-mono-data">{inTesting}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-label text-fg-secondary">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "var(--color-warn-accent)" }} />
                      Awaiting QA
                    </span>
                    <span className="text-label font-semibold font-mono-data">{awaitingReview}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============ Mobile ============ */}
      <div className="md:hidden flex-1 px-5 pb-5 pb-bottom-nav-fab pt-4 flex flex-col gap-5">
        <div
          className="rounded-card p-[18px]"
          style={{
            background: "linear-gradient(152deg, var(--color-card) 0%, var(--color-brand-50) 100%)",
            border: "1px solid var(--color-line)",
            boxShadow: "0 1px 2px rgba(16,42,58,0.04), 0 10px 26px rgba(43,141,184,0.10)",
          }}
        >
          <div className="flex items-baseline justify-between mb-3">
            <span className="text-body font-semibold text-fg">Today&apos;s workload</span>
            <span className="text-label text-fg-muted">{totalActive} active</span>
          </div>
          <div className="flex h-2.5 rounded-full overflow-hidden bg-sunken mb-3.5">
            <div style={{ width: pct(pendingLogin), background: "var(--color-ink-400)" }} />
            <div style={{ width: pct(inTesting), background: "var(--color-brand-500)" }} />
            <div style={{ width: pct(awaitingReview), background: "var(--color-warn-accent)" }} />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <Link href="/samples?status=Pending+Login" className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: "var(--color-ink-400)" }} />
                <span className="text-title font-bold text-fg tracking-tight tabular-nums font-mono-data leading-none">
                  {pendingLogin}
                </span>
              </div>
              <span className="text-label text-fg-muted leading-tight">Pending login</span>
            </Link>
            <Link href="/samples?status=In+Testing" className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: "var(--color-brand-500)" }} />
                <span className="text-title font-bold text-fg tracking-tight tabular-nums font-mono-data leading-none">
                  {inTesting}
                </span>
              </div>
              <span className="text-label text-fg-muted leading-tight">In testing</span>
            </Link>
            <Link href="/samples" className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: "var(--color-warn-accent)" }} />
                <span className="text-title font-bold text-fg tracking-tight tabular-nums font-mono-data leading-none">
                  {awaitingReview}
                </span>
              </div>
              <span className="text-label text-fg-muted leading-tight">Awaiting QA</span>
            </Link>
          </div>
        </div>

        {passRate !== null && (
          <Card className="flex items-center gap-3.5">
            <div className="text-title font-bold text-ok-fg shrink-0 tabular-nums font-mono-data">
              {passRate}%
            </div>
            <div className="flex-1">
              <div className="text-label font-semibold text-fg">Pass rate, last 7 days</div>
              <div className="text-caption text-fg-muted mt-0.5">
                {approvedLast7} approved · {rejectedLast7} rejected
              </div>
            </div>
          </Card>
        )}

        {attentionItems.length > 0 && (
          <div>
            <div className="text-body font-semibold text-fg mb-2.5">Needs attention</div>
            <div className="flex flex-col gap-2.5">
              {attentionItems.map((a, i) => {
                const rejected = a.tag === "REJECTED";
                const iconBg = rejected ? "var(--color-bad-bg)" : "var(--color-warn-bg)";
                const iconColor = rejected ? "var(--color-bad-solid)" : "var(--color-warn-accent)";
                const textColor = rejected ? "var(--color-bad-fg)" : "var(--color-warn-fg)";
                return (
                  <Link
                    key={`${a.tag}-${a.id}`}
                    href={`/samples/${a.id}`}
                    className="flex gap-3 items-center bg-card border border-line rounded-card shadow-raise p-3.5"
                  >
                    <div
                      className="w-10 h-10 rounded-control flex items-center justify-center shrink-0"
                      style={{ background: iconBg }}
                    >
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        {rejected ? (
                          <>
                            <path d="M12 4.5L21 20H3z" />
                            <path d="M12 10.5v4" />
                            <path d="M12 17.4h.01" />
                          </>
                        ) : (
                          <>
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                          </>
                        )}
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-caption font-bold tracking-wide uppercase" style={{ color: textColor }}>
                        {a.tag}
                      </div>
                      <div className="text-body font-semibold text-fg leading-snug mt-0.5 truncate">{a.title}</div>
                      <div className="text-label text-fg-muted mt-0.5 leading-snug truncate">{a.body}</div>
                    </div>
                    <svg width="7" height="12" viewBox="0 0 8 14" className="shrink-0">
                      <path d="M1 1l6 6-6 6" stroke="var(--color-line-strong)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="flex items-baseline justify-between mb-2.5">
            <span className="text-body font-semibold text-fg">My queue</span>
            <Link href="/samples" className="text-body font-semibold text-link">
              See all
            </Link>
          </div>
          <div className="bg-card border border-line rounded-card shadow-raise overflow-hidden">
            {queueSamples.map((s, i) => (
              <Link
                key={s.id}
                href={`/samples/${s.id}`}
                className={`flex items-center gap-3 px-3.5 py-3.5 ${i < queueSamples.length - 1 ? "border-b border-line-soft" : ""}`}
              >
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: s.dotColor }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-body font-semibold text-fg font-mono-data tracking-tight">{s.id}</span>
                    <span className="text-body font-medium text-fg truncate">{s.type}</span>
                  </div>
                  <div className="text-label text-fg-muted mt-0.5 truncate">{s.source}</div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-caption font-semibold" style={{ color: s.dueColor }}>
                    {s.dueLabel}
                  </span>
                  <span className="text-caption text-fg-muted">{s.statusShort}</span>
                </div>
              </Link>
            ))}
            {queueSamples.length === 0 && (
              <div className="px-3.5 py-6 text-center text-label text-fg-muted">No open samples right now.</div>
            )}
          </div>
        </div>

        <div>
          <div className="text-body font-semibold text-fg mb-2.5">Quick actions</div>
          <div className="grid grid-cols-2 gap-2.5">
            {quickActions.map((a) => (
              <Link
                key={a.href + a.label}
                href={a.href}
                className="bg-card border border-line rounded-card shadow-raise px-3.5 py-3.5 flex items-center gap-2.5 min-h-[56px]"
              >
                <div className="w-[34px] h-[34px] rounded-control bg-brand-100 flex items-center justify-center shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-500)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    {a.icon}
                  </svg>
                </div>
                <span className="text-body font-semibold text-fg leading-tight">{a.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <BottomNav active="home" unreadCount={unread} />
      <AssistantWidget />
    </div>
  );
}

function KpiCard({
  dotColor,
  label,
  value,
  caption,
  danger = false,
}: {
  dotColor: string;
  label: string;
  value: number;
  caption: string;
  danger?: boolean;
}) {
  return (
    <div className={`bg-card border rounded-card shadow-raise px-[18px] py-4 ${danger ? "border-bad-bg" : "border-line"}`}>
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: dotColor }} />
        <span className="text-caption font-semibold text-fg-muted uppercase tracking-wide">{label}</span>
      </div>
      <div className={`font-mono-data text-display font-semibold leading-none mt-2 ${danger ? "text-bad-fg" : "text-fg"}`}>
        {value}
      </div>
      <div className="text-caption text-fg-muted mt-1.5">{caption}</div>
    </div>
  );
}
