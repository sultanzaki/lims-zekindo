import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import BackHeader from "@/components/BackHeader";
import Sidebar from "@/components/Sidebar";
import LinkButton from "@/components/ui/LinkButton";
import SectionLabel from "@/components/ui/SectionLabel";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await requirePageUser();
  const [projects, unread] = await Promise.all([
    prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { owner: { select: { name: true } }, samples: { select: { status: true } } },
    }),
    getUnreadCount(user.id),
  ]);
  const groups = [
    { label: "Active", items: projects.filter((p) => p.status !== "Done") },
    { label: "Done", items: projects.filter((p) => p.status === "Done") },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <Sidebar role={user.accessRole} userName={user.name} unreadCount={unread} />
      <BackHeader title="Projects" backHref="/dashboard" />
      <div className="px-5 md:px-8 py-4 pb-28 md:pb-10 flex flex-col gap-3 md:max-w-[760px] md:w-full">
        <LinkButton href="/projects/new" size="sm">New Project</LinkButton>
        {projects.length === 0 && <p className="text-sm text-muted px-1">No projects yet.</p>}
        {groups.map(
          (group) =>
            group.items.length > 0 && (
              <div key={group.label} className="flex flex-col gap-2.5">
                <SectionLabel className="px-1 mt-2">{group.label}</SectionLabel>
                {group.items.map((p) => {
                  const complete = p.samples.filter((s) => s.status === "Complete").length;
                  return (
                    <Link key={p.id} href={`/projects/${p.id}`} className="bg-white border border-border rounded-2xl shadow-card p-4 flex flex-col gap-1">
                      <div className="text-sm font-semibold text-text break-words">{p.name}</div>
                      <div className="text-xs text-muted line-clamp-2">{p.objective}</div>
                      <div className="text-[11px] text-faint">
                        {p.owner.name} · {complete} of {p.samples.length} samples complete
                        {p.targetDate && ` · target ${formatDate(p.targetDate)}`}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )
        )}
      </div>
    </div>
  );
}
