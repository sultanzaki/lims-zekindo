import { Suspense } from "react";
import { ProfileInsights } from "@/components/insights/lists";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { ROLE_LABELS, AccessRole, canReviewAsSupervisor, canManageInventoryAndCatalog, canTriageRequests } from "@/lib/roles";
import BottomNav from "@/components/BottomNav";
import { signOutAction } from "@/lib/actions/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import StatChip from "@/components/ui/StatChip";
import Button from "@/components/ui/Button";
import LinkButton from "@/components/ui/LinkButton";
import SectionLabel from "@/components/ui/SectionLabel";
import Chevron from "@/components/ui/Chevron";
import InstallPwaButton from "@/components/InstallPwaButton";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requirePageUser();
  const unread = await getUnreadCount(user.id);
  const role = user.accessRole;

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [submitted, assigned, actions] = await Promise.all([
    prisma.test.count({ where: { submittedById: user.id } }),
    prisma.deviation.count({ where: { assigneeId: user.id, status: { not: "Closed" } } }),
    prisma.auditLog.count({ where: { userId: user.id, createdAt: { gte: since } } }),
  ]);
  const roleLabel = ROLE_LABELS[role as AccessRole] ?? role;
  const details: [string, string][] = [
    ["Email", user.email],
    ["Employee ID", user.employeeId],
    ["Job title", user.role],
    ["Section", user.section],
    ["Access role", roleLabel],
    ["Member since", formatDate(user.createdAt)],
  ];

  const identity = (
    <div className="w-[54px] h-[54px] rounded-full bg-primary-soft flex items-center justify-center text-lg font-bold text-primary-dark shrink-0">
      {user.initials}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      {/* Phones: the menu screen, which is how everything is reached there. */}
      <div className="md:hidden flex-1 px-5 pt-4 pb-6 pb-bottom-nav flex flex-col gap-5">
        <h1 className="text-[20px] font-bold text-text tracking-tight">Profile</h1>
        <div className="bg-white border border-border rounded-2xl shadow-card p-4 flex items-center gap-3.5">
          {identity}
          <div className="min-w-0 flex-1">
            <div className="text-base font-bold text-text truncate">{user.name}</div>
            <div className="text-[13px] text-muted mt-0.5">{user.role} · {user.section}</div>
            <div className="text-xs text-faint mt-0.5 font-mono-data truncate">{user.employeeId} · {roleLabel}</div>
          </div>
        </div>

        <div>
          <SectionLabel className="mb-2 px-1">Tools</SectionLabel>
          <div className="bg-white border border-border rounded-2xl shadow-card overflow-hidden">
            <SettingsRow label="TAT Calendar" subtitle="View open samples by due date" href="/calendar" last />
          </div>
        </div>

        {(canReviewAsSupervisor(role) || canManageInventoryAndCatalog(role)) && (
          <div>
            <SectionLabel className="mb-2 px-1">Lab Management</SectionLabel>
            <div className="bg-white border border-border rounded-2xl shadow-card overflow-hidden">
              <SettingsRow label="Open Lab Management" subtitle="Analytics, catalog, inventory & admin" href="/admin" last />
            </div>
          </div>
        )}

        <div>
          <SectionLabel className="mb-2 px-1">Settings</SectionLabel>
          <div className="bg-white border border-border rounded-2xl shadow-card overflow-hidden">
            <InstallPwaButton />
            <SettingsRow label="Change Password" href="/profile/change-password" />
            {canTriageRequests(user.accessRole) && <SettingsRow label="Test Requests" href="/requests" />}
            <SettingsRow label="Projects" href="/projects" />
            <SettingsRow label="SDS Library" href="/sds" />
            <SettingsRow label="Notification Settings" href="/profile/notifications" />
            <SettingsRow label="Help & Support" href="/help" last />
          </div>
        </div>

        <form action={signOutAction}>
          <button type="submit" className="w-full text-center text-sm font-semibold text-danger py-3.5 cursor-pointer bg-white border border-border rounded-2xl shadow-card-sm min-h-[50px]">
            Sign Out
          </button>
        </form>
        <div className="text-center text-[11px] text-faint mt-auto">
          Zekindo LIMS · v1.4.2
          <br />
          Powered by Product Specialist Microbiology
        </div>
      </div>

      {/* Desktop: the sidebar already holds the menu, so this is about the person. */}
      <div className="hidden md:flex w-full max-w-[1680px] mx-auto px-9 pt-7 pb-10 flex-col gap-4">
        <div>
          <h1 className="text-[20px] font-bold text-text tracking-tight">Profile</h1>
          <p className="text-[13px] text-muted mt-0.5">Your account and your work</p>
        </div>

        <div className="bg-white border border-border rounded-2xl shadow-card overflow-hidden">
          <div aria-hidden className="h-20 bg-[linear-gradient(135deg,#2b8db8,#1a5f7a)]" />
          <div className="px-6 pb-5 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4 min-w-0">
              <div className="-mt-8 rounded-full ring-4 ring-white">{identity}</div>
              <div className="min-w-0 pt-3">
                <div className="text-lg font-bold text-text truncate">{user.name}</div>
                <div className="text-[13px] text-muted">{user.role} · {user.section}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <LinkButton href="/profile/change-password" size="sm" variant="secondary" fullWidth={false}>Change password</LinkButton>
              <LinkButton href="/profile/notifications" size="sm" variant="secondary" fullWidth={false}>Email settings</LinkButton>
              <form action={signOutAction}>
                <Button type="submit" size="sm" variant="outlineDanger" fullWidth={false}>Sign out</Button>
              </form>
            </div>
          </div>
        </div>

        <div className="flex gap-2.5">
          <StatChip label="Results you submitted" value={submitted} />
          <StatChip label="Your actions, last 30 days" value={actions} dotColor="#28A745" />
          <StatChip label="Deviations assigned to you" value={assigned} dotColor={assigned ? "#D0021B" : "#93A6B0"} />
        </div>

        <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
          <section className="bg-white border border-border rounded-2xl shadow-card p-5">
            <h2 className="text-[13px] font-semibold text-text mb-2">Account details</h2>
            <dl>
              {details.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2 border-t border-border-soft text-xs">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-semibold text-text text-right break-all">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[11px] text-faint mt-3">To change these details, ask your Lab Manager. LIMS v1.4.2</p>
          </section>
          <Suspense fallback={null}>
            <ProfileInsights userId={user.id} />
          </Suspense>
        </div>
      </div>

      <BottomNav active="profile" unreadCount={unread} />
    </div>
  );
}

function SettingsRow({ label, subtitle, href, last }: { label: string; subtitle?: string; href?: string; last?: boolean }) {
  const content = (
    <div className={`flex items-center justify-between px-4 py-3.5 min-h-[52px] ${last ? "" : "border-b border-border-soft"}`}>
      <div>
        <span className="text-sm font-medium text-text block">{label}</span>
        {subtitle && <span className="text-[11px] text-muted block mt-0.5">{subtitle}</span>}
      </div>
      <Chevron />
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}
