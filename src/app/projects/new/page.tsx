import { requirePageUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { prisma } from "@/lib/db";
import BackHeader from "@/components/BackHeader";
import Sidebar from "@/components/Sidebar";
import { ProjectDetailsForm } from "@/components/ProjectForms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New Project" };

export default async function NewProjectPage() {
  const user = await requirePageUser();
  const [people, unread] = await Promise.all([
    prisma.user.findMany({ where: { active: true, id: { not: user.id } }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getUnreadCount(user.id),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <Sidebar role={user.accessRole} userName={user.name} unreadCount={unread} />
      <BackHeader title="New Project" backHref="/projects" />
      <div className="px-5 md:px-8 py-4 pb-28 md:pb-10 md:max-w-[640px] md:w-full">
        <div className="bg-white border border-border rounded-2xl shadow-card p-4">
          <ProjectDetailsForm people={people} />
        </div>
      </div>
    </div>
  );
}
