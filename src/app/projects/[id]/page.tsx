import EmptyState from "@/components/ui/EmptyState";
import Page, { HeaderLink, Panel } from "@/components/ui/Page";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { canEditProject } from "@/lib/projects";
import { removeProjectSampleAction } from "@/lib/actions/projects";
import StatusBadge from "@/components/StatusBadge";
import { AddSampleForm, ProjectDetailsForm, ProjectStatusForm } from "@/components/ProjectForms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Project" };


export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      owner: { select: { name: true } },
      members: { include: { user: { select: { name: true } } } },
      samples: { orderBy: { receivedDate: "asc" }, select: { id: true, name: true, type: true, status: true, receivedDate: true, conclusion: true } },
    },
  });
  if (!project) notFound();

  const editable = canEditProject(user, project);
  const done = project.status === "Done";
  const [unassigned, people] = await Promise.all([
    editable && !done
      ? prisma.sample.findMany({ where: { projectId: null }, orderBy: { createdAt: "desc" }, take: 200, select: { id: true, name: true, type: true } })
      : [],
    editable ? prisma.user.findMany({ where: { active: true, id: { not: project.ownerId } }, orderBy: { name: "asc" }, select: { id: true, name: true } }) : [],
  ]);
  const complete = project.samples.filter((s) => s.status === "Complete").length;

  return (
    <Page
      title={project.name}
      backHref="/projects"
      subtitle={`Owner ${project.owner.name}${project.targetDate ? ` · target ${formatDate(project.targetDate)}` : ""}`}
      badge={
        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${done ? "bg-success-bg text-success-dark" : "bg-primary-soft text-primary-dark"}`}>
          {done ? "Done" : "Active"}
        </span>
      }
      actions={editable && !done && <HeaderLink href={`/samples/new?projectId=${project.id}`}>Log new sample</HeaderLink>}
    >
      <div className="grid gap-3.5 md:gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="flex flex-col gap-3.5 md:gap-5 min-w-0">
          <Panel title="Objective">
            <p className="text-sm text-text whitespace-pre-wrap break-words">{project.objective}</p>
          </Panel>
          {done && project.conclusion && (
            <Panel title="Conclusion">
              <p className="text-sm text-text whitespace-pre-wrap break-words">{project.conclusion}</p>
            </Panel>
          )}
          <Panel title="Samples" description={`${complete} of ${project.samples.length} complete`}>
            {project.samples.length === 0 && <EmptyState>No samples in this project yet.</EmptyState>}
            {project.samples.map((s) => (
              <div key={s.id} className="border-t border-border-soft py-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/samples/${s.id}`} className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-text break-words">{s.name || s.type}</div>
                    <div className="text-[11px] text-faint">{s.id} · {s.type} · received {formatDate(s.receivedDate)}</div>
                  </Link>
                  <StatusBadge status={s.status} />
                  {editable && !done && (
                    <form action={removeProjectSampleAction.bind(null, project.id, s.id)}>
                      <button type="submit" aria-label="Remove from project" title="Remove from project" className="w-7 h-7 rounded-full text-faint hover:text-danger hover:bg-danger-bg cursor-pointer">×</button>
                    </form>
                  )}
                </div>
                {s.conclusion && <p className="text-xs text-muted whitespace-pre-wrap break-words">{s.conclusion}</p>}
              </div>
            ))}
          </Panel>
        </div>

        <div className="flex flex-col gap-3.5 md:gap-5">
          {editable && !done && (
            <Panel title="Add existing sample">
              <AddSampleForm projectId={project.id} samples={unassigned.map((s) => ({ id: s.id, label: `${s.id} · ${s.name || s.type}` }))} />
            </Panel>
          )}
          <Panel title="Team">
            {[project.owner.name, ...project.members.map((m) => m.user.name)].map((name, i) => (
              <div key={name + i} className="flex items-center justify-between py-1.5 text-[13px]">
                <span className="text-text">{name}</span>
                <span className="text-[11px] text-faint">{i === 0 ? "Owner" : "Member"}</span>
              </div>
            ))}
          </Panel>
          {editable && !done && (
            <Panel>
              <details>
                <summary className="text-sm font-semibold text-text cursor-pointer">Edit project</summary>
                <div className="mt-3">
                  <ProjectDetailsForm
                    people={people}
                    project={{
                      id: project.id,
                      name: project.name,
                      objective: project.objective,
                      targetDate: project.targetDate?.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }) ?? "",
                      memberIds: project.members.map((m) => m.userId),
                    }}
                  />
                </div>
              </details>
            </Panel>
          )}
          {editable && (
            <Panel title={done ? "Reopen" : "Close project"} description={done ? undefined : "A final conclusion is required."}>
              <ProjectStatusForm projectId={project.id} done={done} conclusion={project.conclusion ?? ""} />
            </Panel>
          )}
        </div>
      </div>
    </Page>
  );
}
