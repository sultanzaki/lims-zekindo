import Page, { Panel } from "@/components/ui/Page";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProjectDetailsForm } from "@/components/ProjectForms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New Project" };

export default async function NewProjectPage() {
  const user = await requirePageUser();
  const [people] = await Promise.all([
    prisma.user.findMany({ where: { active: true, id: { not: user.id } }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <Page title="New Project" subtitle="Describe the study, then add its samples" backHref="/projects">
      <div className="grid gap-3.5 md:gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Panel>
          <ProjectDetailsForm people={people} />
        </Panel>
        <Panel title="How projects work">
          <ul className="list-disc pl-4 text-body text-fg-muted flex flex-col gap-1.5">
            <li>A project groups the samples of one study.</li>
            <li>Add existing samples, or log new ones from the project page.</li>
            <li>You and the members can edit it, as can Supervisors.</li>
            <li>Closing it records the final conclusion.</li>
          </ul>
        </Panel>
      </div>
    </Page>
  );
}
