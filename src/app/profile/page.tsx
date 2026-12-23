import { Suspense } from "react";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { ROLE_LABELS, AccessRole, canReviewAsSupervisor, canManageInventoryAndCatalog, canTriageRequests } from "@/lib/roles";
import BottomNav from "@/components/BottomNav";
import { signOutAction } from "@/lib/actions/auth";
import DesktopProfile from "@/components/profile/DesktopProfile";
import SectionLabel from "@/components/ui/SectionLabel";
import Chevron from "@/components/ui/Chevron";
import InstallPwaButton from "@/components/InstallPwaButton";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requirePageUser();
  const unread = await getUnreadCount(user.id);
  const role = user.accessRole;

  const roleLabel = ROLE_LABELS[role as AccessRole] ?? role;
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
      <Suspense fallback={null}>
        <DesktopProfile user={user} roleLabel={roleLabel} />
      </Suspense>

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
