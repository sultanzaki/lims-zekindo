"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleActionError } from "@/lib/userFacingError";
import { MAX_WORKSHEET_BYTES } from "@/lib/worksheet";

export type SaveWorksheetResult = { version: number } | { error: string };

const STALE = "Someone else saved this worksheet. Copy your changes, reload the page, then add them again.";

export async function saveWorksheetAction(testId: string, json: string, expectedVersion: number): Promise<SaveWorksheetResult> {
  const user = await requireUser();
  if (Buffer.byteLength(json, "utf8") > MAX_WORKSHEET_BYTES) {
    return { error: "The worksheet is larger than 1 MB. Attach very large raw data as a file instead." };
  }

  try {
    const data = JSON.parse(json);
    if (!data || typeof data !== "object" || !Array.isArray(data.sheetOrder)) return { error: "The worksheet could not be read." };

    const test = await prisma.test.findUnique({ where: { id: testId }, include: { worksheet: { select: { version: true } } } });
    if (!test) return { error: "Test not found." };
    if (test.status !== "pending") return { error: "This result is already submitted, so the worksheet is locked." };

    if (!test.worksheet) {
      if (expectedVersion !== 0) return { error: STALE };
      await prisma.testWorksheet.create({ data: { testId, data, updatedBy: user.name } });
    } else {
      const updated = await prisma.testWorksheet.updateMany({
        where: { testId, version: expectedVersion, test: { status: "pending" } },
        data: { data, version: { increment: 1 }, updatedBy: user.name },
      });
      if (updated.count === 0) return { error: STALE };
    }

    const version = test.worksheet ? expectedVersion + 1 : 1;
    await logAudit({ userId: user.id, action: "test.worksheet_saved", entityType: "Test", entityId: testId, detail: `${test.sampleId}: ${test.name} (version ${version})` });
    revalidatePath(`/samples/${test.sampleId}`);
    revalidatePath(`/samples/${test.sampleId}/tests/${testId}`);
    return { version };
  } catch (e) {
    return handleActionError(e);
  }
}
