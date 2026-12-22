import { requirePageUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { setEmailNotificationsAction } from "@/lib/actions/notification-settings";
import BackHeader from "@/components/BackHeader";
import Sidebar from "@/components/Sidebar";
import Button from "@/components/ui/Button";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Notification Settings" };

export default async function NotificationSettingsPage() {
  const user = await requirePageUser();
  const unread = await getUnreadCount(user.id);
  const on = user.emailNotifications;

  return (
    <div className="min-h-screen flex flex-col bg-white md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <Sidebar role={user.accessRole} userName={user.name} unreadCount={unread} />
      <BackHeader title="Notification Settings" backHref="/profile" />
      <div className="flex-1 px-5 md:px-8 pt-4.5 pb-28 md:pb-10 md:max-w-[480px] md:w-full flex flex-col gap-4">
        <div className="border border-border rounded-2xl p-4">
          <div className="text-sm font-semibold text-text">Email notifications: {on ? "On" : "Off"}</div>
          <p className="text-[13px] text-muted mt-1">
            Lab notifications are sent to <span className="font-semibold break-all">{user.email}</span>. In-app alerts stay on either way.
          </p>
        </div>
        <form action={setEmailNotificationsAction}>
          <input type="hidden" name="enabled" value={String(!on)} />
          <Button type="submit">{on ? "Turn off email" : "Turn on email"}</Button>
        </form>
      </div>
    </div>
  );
}
