import { Suspense } from "react";
import { IntakeAside } from "@/components/insights/lists";
import { requirePageUser } from "@/lib/auth";
import { getNextSampleId } from "@/lib/data";
import { prisma } from "@/lib/db";
import BackHeader from "@/components/BackHeader";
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
  const [nextSampleId, sampleTypes, businessUnits, testCatalogRows, testPanelRows] = await Promise.all([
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
    <div className="min-h-screen flex flex-col bg-white md:bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title="New Sample" backHref={request ? "/requests" : project ? `/projects/${project.id}` : "/dashboard"} />
      <div className="md:flex-1 md:w-full md:max-w-[1680px] md:mx-auto md:grid md:grid-cols-[minmax(0,1fr)_360px] md:items-start md:gap-6 md:px-9 md:py-6">
        <div className="flex flex-col md:bg-white md:border md:border-border md:rounded-2xl md:shadow-card md:min-w-0">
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
        <div className="hidden md:flex md:flex-col md:gap-4">
          <Suspense fallback={null}>
            <IntakeAside />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
