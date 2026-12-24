import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageSds } from "@/lib/roles";
import { r2Configured } from "@/lib/r2";
import SdsShell from "@/components/sds/SdsShell";
import { SdsBulkFiles, SdsImportForm } from "@/components/sds/SdsForms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Import SDS" };

const card = "bg-card border border-line rounded-card shadow-raise p-4 flex flex-col gap-3";

export default async function ImportSdsPage() {
  const user = await requirePageUser();
  if (!canManageSds(user.accessRole)) redirect("/sds");
  const [total, waiting] = await Promise.all([prisma.sdsDocument.count(), prisma.sdsDocument.count({ where: { storageKey: null, md5: { not: null } } })]);

  return (
    <SdsShell title="Import SDS" backHref="/sds">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div className={card}>
        <h2 className="text-body font-semibold text-fg">1. Data</h2>
        <p className="text-label text-fg-muted">Upload the cleaned data file once. Records that already exist are not duplicated. {total} records are stored.</p>
        <SdsImportForm />
      </div>
      <div className={card}>
        <h2 className="text-body font-semibold text-fg">2. PDF Files</h2>
        <p className="text-label text-fg-muted">
          Select the original PDF files downloaded from Drive; many can be selected at once. Each file is matched to its record automatically. {waiting} records are waiting for a file.
        </p>
        {r2Configured() ? <SdsBulkFiles /> : <p className="text-label text-warn-fg">File storage (R2) is not configured yet.</p>}
      </div>
      </div>
    </SdsShell>
  );
}
