import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { canEditProject } from "@/lib/projects";
import { removeProjectSampleAction } from "@/lib/actions/projects";
import BackHeader from "@/components/BackHeader";
import Sidebar from "@/components/Sidebar";
import StatusBadge from "@/components/StatusBadge";
import LinkButton from "@/components/ui/LinkButton";
import SectionLabel from "@/components/ui/SectionLabel";
import { AddSampleForm, ProjectDetailsForm, ProjectStatusForm } from "@/components/ProjectForms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Project" };

const card = "bg-white border border-border rounded-2xl shadow-card p-4";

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
  const [unassigned, people, unread] = await Promise.all([
    editable && !done
      ? prisma.sample.findMany({ where: { projectId: null }, orderBy: { createdAt: "desc" }, take: 200, select: { id: true, name: true, type: true } })
      : [],
    editable ? prisma.user.findMany({ where: { active: true, id: { not: project.ownerId } }, orderBy: { name: "asc" }, select: { id: true, name: true } }) : [],
    getUnreadCount(user.id),
  ]);
  const complete = project.samples.filter((s) => s.status === "Complete").length;

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <Sidebar role={user.accessRole} userName={user.name} unreadCount={unread} />
      <BackHeader title={project.name} backHref="/projects" />
      <div className="px-5 md:px-8 py-4 pb-28 md:pb-10 flex flex-col gap-3 md:max-w-[760px] md:w-full">
        <div className={`${card} flex flex-col gap-2`}>
          <p className="text-sm text-text whitespace-pre-wrap break-words">{project.objective}</p>
          <div className="text-xs text-muted">
            {done ? "Done" : "Active"} · Owner {project.owner.name}
            {project.targetDate && ` · target ${formatDate(project.targetDate)}`}
          </div>
          {project.members.length > 0 && <div className="text-xs text-muted">Members: {project.members.map((m) => m.user.name).join(", ")}</div>}
        </div>

        {done && project.conclusion && (
          <div className={card}>
            <div className="text-[11px] text-faint tracking-wide uppercase font-semibold">Conclusion</div>
            <p className="text-sm text-text mt-1 whitespace-pre-wrap break-words">{project.conclusion}</p>
          </div>
        )}

        <SectionLabel className="px-1 mt-2">
          Samples ({complete} of {project.samples.length} complete)
        </SectionLabel>
        {project.samples.map((s) => (
          <div key={s.id} className={`${card} flex flex-col gap-1.5`}>
            <div className="flex items-start justify-between gap-3">
              <Link href={`/samples/${s.id}`} className="min-w-0">
                <div className="text-sm font-semibold text-text break-words">{s.name || s.type}</div>
                <div className="text-[11px] text-faint">{s.id} · received {formatDate(s.receivedDate)}</div>
              </Link>
              <StatusBadge status={s.status} />
            </div>
            {s.conclusion && <p className="text-xs text-muted whitespace-pre-wrap break-words">{s.conclusion}</p>}
            {editable && !done && (
              <form action={removeProjectSampleAction.bind(null, project.id, s.id)}>
                <button type="submit" className="text-[11px] font-semibold text-danger cursor-pointer">Remove from project</button>
              </form>
            )}
          </div>
        ))}

        {editable && !done && (
          <div className={`${card} flex flex-col gap-2.5`}>
            <LinkButton href={`/samples/new?projectId=${project.id}`} size="sm">Log a new sample for this project</LinkButton>
            <AddSampleForm projectId={project.id} samples={unassigned.map((s) => ({ id: s.id, label: `${s.id} · ${s.name || s.type}` }))} />
          </div>
        )}

        {editable && (
          <>
            {!done && (
              <details className={card}>
                <summary className="text-[13px] font-semibold text-text cursor-pointer">Edit project</summary>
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
            )}
            <div className={card}>
              <ProjectStatusForm projectId={project.id} done={done} conclusion={project.conclusion ?? ""} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
