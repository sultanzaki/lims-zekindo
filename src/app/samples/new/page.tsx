import { requirePageUser } from "@/lib/auth";
import { getNextSampleId, getUnreadCount } from "@/lib/data";
import { prisma } from "@/lib/db";
import BackHeader from "@/components/BackHeader";
import Sidebar from "@/components/Sidebar";
import NewSampleForm from "@/components/NewSampleForm";
import { canTriageRequests } from "@/lib/roles";
import { OPEN_REQUEST_STATUSES } from "@/lib/test-requests";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New Sample" };

export default async function NewSamplePage({ searchParams }: { searchParams: Promise<{ requestId?: string; projectId?: string }> }) {
  const user = await requirePageUser();
  const { requestId, projectId } = await searchParams;
  const project = projectId ? await prisma.project.findFirst({ where: { id: projectId, status: "Active" }, select: { id: true, name: true } }) : null;
  const request =
    requestId && canTriageRequests(user.accessRole)
      ? await prisma.testRequest.findFirst({
          where: { id: requestId, status: { in: OPEN_REQUEST_STATUSES } },
          select: { id: true, code: true, name: true, email: true, businessUnit: true, sampleName: true, description: true, testsWanted: true, reply: true, priority: true },
        })
      : null;
  const [nextSampleId, sampleTypes, businessUnits, testCatalogRows, testPanelRows, unread] = await Promise.all([
    getNextSampleId(),
    prisma.sampleTypeCatalog.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, tests: { where: { active: true }, select: { id: true } } },
    }),
    prisma.businessUnit.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.testCatalog.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, spec: true, sampleTypeId: true, sampleType: { select: { name: true } } },
    }),
    prisma.testPanel.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    }),
    getUnreadCount(user.id),
  ]);

  const testCatalog = testCatalogRows.map((t) => ({
    id: t.id,
    name: t.name,
    spec: t.spec,
    sampleTypeId: t.sampleTypeId,
    sampleTypeName: t.sampleType.name,
  }));
  const testPanels = testPanelRows.map((p) => ({ id: p.id, name: p.name, testCatalogIds: p.testCatalogIds as string[] }));

  return (
    <div className="min-h-screen flex flex-col bg-white md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <Sidebar role={user.accessRole} userName={user.name} unreadCount={unread} />
      <BackHeader title="New Sample" backHref={request ? "/requests" : project ? `/projects/${project.id}` : "/dashboard"} />
      <NewSampleForm
        nextSampleId={nextSampleId}
        defaultCollectedBy={user.name}
        defaultRequestor={user.name}
        sampleTypes={sampleTypes}
        businessUnits={businessUnits}
        testCatalog={testCatalog}
        testPanels={testPanels}
        request={request}
        project={project}
      />
    </div>
  );
}
