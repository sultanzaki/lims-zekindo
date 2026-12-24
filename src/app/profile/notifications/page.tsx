import Page, { Panel } from "@/components/ui/Page";
import { requirePageUser } from "@/lib/auth";
import { setEmailNotificationsAction } from "@/lib/actions/notification-settings";
import Button from "@/components/ui/Button";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Notification Settings" };

export default async function NotificationSettingsPage() {
  const user = await requirePageUser();
  const on = user.emailNotifications;

  return (
    <Page title="Notification Settings" subtitle="Choose what reaches your inbox" backHref="/profile">
      <div className="grid gap-3.5 md:gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Panel title={`Email notifications: ${on ? "On" : "Off"}`}>
          <p className="text-body text-fg-muted mb-4">
            Lab notifications are sent to <span className="font-semibold break-all">{user.email}</span>. In-app alerts stay on either way.
          </p>
          <form action={setEmailNotificationsAction} className="md:max-w-60">
            <input type="hidden" name="enabled" value={String(!on)} />
            <Button type="submit">{on ? "Turn off email" : "Turn on email"}</Button>
          </form>
        </Panel>
        <Panel title="When email is sent">
          <ul className="list-disc pl-4 text-body text-fg-muted flex flex-col gap-1.5">
            <li>A result you submitted is reviewed or rejected.</li>
            <li>A new test request arrives, if you handle requests.</li>
            <li>Daily reminders for calibration, expiry and overdue work.</li>
            <li>Password resets are always sent.</li>
          </ul>
        </Panel>
      </div>
    </Page>
  );
}
