import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import BackHeader from "@/components/BackHeader";
import WorksheetWorkspace from "@/components/WorksheetWorkspace";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Worksheet" };

export default async function WorksheetPage({ params }: { params: Promise<{ id: string; testId: string }> }) {
  const { id, testId } = await params;
  await requirePageUser();
  const [test] = await Promise.all([
    prisma.test.findUnique({ where: { id: testId }, include: { worksheet: true } }),
  ]);
  if (!test || test.sampleId !== id) notFound();

  const editable = test.status === "pending";

  return (
    <div className="h-dvh flex flex-col bg-page md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title={test.name} backHref={editable ? `/samples/${id}/tests/${testId}` : `/samples/${id}`} />
      <div className="flex-1 min-h-0 flex flex-col gap-2 px-4 md:px-6 pt-3 pb-24 md:pb-4 overflow-auto">
        <div className="text-label text-fg-muted">
          {id}
          {test.worksheet && ` · last saved by ${test.worksheet.updatedBy}`}
          {!editable && " · locked after submission"}
        </div>
        <WorksheetWorkspace testId={test.id} data={test.worksheet?.data ?? null} version={test.worksheet?.version ?? 0} editable={editable} />
      </div>
    </div>
  );
}
