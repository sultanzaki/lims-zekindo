import { getCurrentUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import Sidebar from "@/components/Sidebar";

// Rendered once by the root layout, so it stays on screen between pages instead
// of being rebuilt on every navigation.
export default async function AppSidebar() {
  const user = await getCurrentUser();
  if (!user || !user.active) return null;
  const unread = await getUnreadCount(user.id);
  return <Sidebar role={user.accessRole} userName={user.name} unreadCount={unread} />;
}
