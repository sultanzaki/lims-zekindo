import Page, { Panel } from "@/components/ui/Page";
import { requirePageUser } from "@/lib/auth";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Change Password" };

export default async function ChangePasswordPage() {
  await requirePageUser();

  return (
    <Page title="Change Password" subtitle="Your other sessions are signed out afterwards" backHref="/profile">
      <div className="grid gap-3.5 md:gap-5 lg:grid-cols-[minmax(0,480px)_340px] lg:items-start">
        <Panel>
          <ChangePasswordForm />
        </Panel>
        <Panel title="A good password">
          <ul className="list-disc pl-4 text-body text-fg-muted flex flex-col gap-1.5">
            <li>At least 8 characters, longer is better.</li>
            <li>Not used on another site.</li>
            <li>Never shared: your password is your electronic signature.</li>
          </ul>
        </Panel>
      </div>
    </Page>
  );
}
