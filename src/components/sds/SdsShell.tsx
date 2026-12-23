import { getUnreadCount } from "@/lib/data";
import BackHeader from "@/components/BackHeader";
import Sidebar from "@/components/Sidebar";

export default async function SdsShell({
  user,
  title,
  backHref,
  children,
}: {
  user: { id: string; name: string; accessRole: string };
  title: string;
  backHref: string;
  children: React.ReactNode;
}) {
  const unread = await getUnreadCount(user.id);
  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <Sidebar role={user.accessRole} userName={user.name} unreadCount={unread} />
      <BackHeader title={title} backHref={backHref} />
      <div className="px-5 md:px-8 py-4 pb-28 md:pb-10 flex flex-col gap-3 md:max-w-[880px] md:w-full">{children}</div>
    </div>
  );
}
