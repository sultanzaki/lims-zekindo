import { notFound, redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageSds } from "@/lib/roles";
import SdsShell from "@/components/sds/SdsShell";
import { SdsForm, type SdsFormValues } from "@/components/sds/SdsForms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Edit SDS" };

export default async function EditSdsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await requirePageUser();
  if (!canManageSds(user.accessRole)) redirect("/sds");
  const { id } = await searchParams;
  const d = id ? await prisma.sdsDocument.findUnique({ where: { id }, include: { ingredients: { orderBy: { order: "asc" } } } }) : null;
  if (id && !d) notFound();

  const values: SdsFormValues = {
    product: d?.product ?? "",
    series: d?.series ?? "",
    language: d?.language ?? "EN",
    kind: d?.kind ?? "Component",
    revisionDate: d?.revisionDate?.toISOString().slice(0, 10) ?? "",
    supplier: d?.supplier ?? "",
    signalWord: d?.signalWord ?? "",
    pictograms: d?.pictograms ?? [],
    hCodes: d?.hCodes.join(", ") ?? "",
    pCodes: d?.pCodes.join(", ") ?? "",
    hStatements: d?.hStatements ?? "",
    unNumber: d?.unNumber ?? "",
    shippingName: d?.shippingName ?? "",
    transportClass: d?.transportClass ?? "",
    packingGroup: d?.packingGroup ?? "",
    flashPoint: d?.flashPoint ?? "",
    physicalState: d?.physicalState ?? "",
    properties: (d?.properties ?? {}) as Record<string, string>,
    ingredients: d?.ingredients.map((i) => ({ name: i.name, asWritten: i.asWritten ?? i.name, cas: i.cas ?? "", family: i.family, text: i.text ?? "" })) ?? [],
  };

  return (
    <SdsShell user={user} title={d ? "Edit SDS" : "Add SDS"} backHref={d ? `/sds/product?name=${encodeURIComponent(d.product)}` : "/sds"}>
      <SdsForm documentId={d?.id ?? null} values={values} />
    </SdsShell>
  );
}
