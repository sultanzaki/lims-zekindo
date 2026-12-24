import { Suspense } from "react";
import { WaitingForYou } from "@/components/insights/lists";
import Page, { Panel } from "@/components/ui/Page";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { relativeTime } from "@/lib/format";
import { notifAccent } from "@/lib/notifications";
import BottomNav from "@/components/BottomNav";
import { markAllReadAction } from "@/lib/actions/notifications";
import EmptyState from "@/components/ui/EmptyState";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requirePageUser();

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  // Count unread separately so it stays accurate even after the 50-row cap
  // (a user with 200 unread notifications still sees the true badge count).
  const unreadCount = await prisma.notification.count({ where: { userId: user.id, unread: true } });

  return (
    <>
      <Page
        title="Alerts"
        subtitle={unreadCount ? `${unreadCount} unread` : "Everything has been read"}
        backHref="/dashboard"
        actions={
          <form action={markAllReadAction}>
            <button type="submit" className="text-body font-semibold text-link cursor-pointer">Mark all read</button>
          </form>
        }
      >
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="flex flex-col gap-2.5 min-w-0">
        {notifications.map((n, i) => {
          const accent = notifAccent(n.title);
          return (
            <Link
              key={n.id}
              href={n.sampleId ? `/samples/${n.sampleId}` : "/notifications"}
              className="flex gap-3 items-start rounded-card shadow-raise p-3.5 border"
              style={{
                background: n.unread ? "var(--color-card)" : "var(--color-page)",
                borderColor: n.unread ? "var(--color-line)" : "var(--color-sunken)",
                } as React.CSSProperties}
            >
              <div
                className="w-[30px] h-[30px] rounded-control flex items-center justify-center shrink-0 mt-px"
                style={{ background: accent.bg }}
              >
                <div className="w-[9px] h-[9px] rounded-full" style={{ background: accent.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2.5">
                  <span className="text-body font-semibold text-fg leading-tight">{n.title}</span>
                  <span className="text-caption text-fg-muted whitespace-nowrap shrink-0">{relativeTime(n.createdAt)}</span>
                </div>
                <div className="text-body text-fg-secondary mt-1 leading-snug">{n.body}</div>
                {n.sampleId && (
                  <div className="text-label font-semibold text-link mt-1.5 font-mono-data">{n.sampleId} →</div>
                )}
              </div>
            </Link>
          );
        })}
          {notifications.length === 0 && (
            <Panel>
              <EmptyState mascot mood="sleep">No notifications yet.</EmptyState>
            </Panel>
          )}
        </div>
        <div className="hidden md:flex md:flex-col md:gap-4">
          <Suspense fallback={null}>
            <WaitingForYou role={user.accessRole} />
          </Suspense>
        </div>
        </div>
      </Page>
      <BottomNav active="notif" unreadCount={unreadCount} />
    </>
  );
}
