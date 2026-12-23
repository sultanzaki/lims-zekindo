import { Suspense } from "react";
import { ProjectInsights } from "@/components/insights/lists";
import EmptyState from "@/components/ui/EmptyState";
import StatChip from "@/components/ui/StatChip";
import Page, { HeaderLink, Panel, Stats } from "@/components/ui/Page";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import SectionLabel from "@/components/ui/SectionLabel";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  await requirePageUser();
  const [projects] = await Promise.all([
    prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { owner: { select: { name: true } }, samples: { select: { status: true } } },
    }),
  ]);
  const groups = [
    { label: "Active", items: projects.filter((p) => p.status !== "Done") },
    { label: "Done", items: projects.filter((p) => p.status === "Done") },
  ];

  const samples = projects.flatMap((project) => project.samples);
  const active = groups[0].items.length;

  return (
    <Page
      title="Projects"
      subtitle="Studies that group related samples"
      backHref="/dashboard"
      actions={<HeaderLink href="/projects/new">New Project</HeaderLink>}
    >
      <Stats>
        <StatChip label="Active" value={active} dotColor="#2B8DB8" />
        <StatChip label="Done" value={groups[1].items.length} dotColor="#28A745" />
        <StatChip label="Samples in projects" value={samples.length} />
        <StatChip label="Samples complete" value={samples.filter((s) => s.status === "Complete").length} />
      </Stats>
      <Suspense fallback={null}>
        <ProjectInsights />
      </Suspense>
      {projects.length === 0 && (
        <Panel>
          <EmptyState>No projects yet. Create one to group the samples of a study.</EmptyState>
        </Panel>
      )}
      {groups.map(
        (group) =>
          group.items.length > 0 && (
            <div key={group.label} className="flex flex-col gap-2.5">
              <SectionLabel className="px-1">{group.label}</SectionLabel>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {group.items.map((p) => {
                  const complete = p.samples.filter((s) => s.status === "Complete").length;
                  const percent = p.samples.length ? Math.round((complete / p.samples.length) * 100) : 0;
                  return (
                    <Link key={p.id} href={`/projects/${p.id}`} className="bg-white border border-border rounded-2xl shadow-card p-4 md:p-5 flex flex-col gap-2 hover:border-primary/40 transition-colors">
                      <div className="text-sm font-semibold text-text break-words">{p.name}</div>
                      <div className="text-xs text-muted line-clamp-2 min-h-8">{p.objective}</div>
                      <div className="h-1.5 rounded-full bg-chip-bg overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${percent}%` }} />
                      </div>
                      <div className="flex justify-between text-[11px] text-muted">
                        <span>{complete} of {p.samples.length} samples complete</span>
                        {p.targetDate && <span>Target {formatDate(p.targetDate)}</span>}
                      </div>
                      <div className="text-[11px] text-faint">{p.owner.name}</div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )
      )}
    </Page>
  );
}
