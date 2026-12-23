import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageSds } from "@/lib/roles";
import { productGaps } from "@/lib/sds";
import LinkButton from "@/components/ui/LinkButton";
import SdsShell from "@/components/sds/SdsShell";
import SdsLibrary, { type ProductRow } from "@/components/sds/SdsLibrary";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "SDS Library" };

export default async function SdsPage() {
  const user = await requirePageUser();
  const documents = await prisma.sdsDocument.findMany({
    where: { archived: false },
    orderBy: { product: "asc" },
    select: { product: true, series: true, language: true, kind: true, revisionDate: true, signalWord: true, pictograms: true },
  });

  const grouped = new Map<string, typeof documents>();
  for (const d of documents) grouped.set(d.product, [...(grouped.get(d.product) ?? []), d]);
  const products: ProductRow[] = [...grouped].map(([product, docs]) => ({
    product,
    series: docs.find((d) => d.series)?.series ?? null,
    // The most severe statement among the product's sheets.
    signalWord: docs.some((d) => d.signalWord === "Danger") ? "Danger" : docs.some((d) => d.signalWord === "Warning") ? "Warning" : null,
    pictograms: [...new Set(docs.flatMap((d) => d.pictograms))].sort(),
    documents: docs.length,
    ...productGaps(docs),
  }));
  const manage = canManageSds(user.accessRole);

  return (
    <SdsShell user={user} title="SDS Library" backHref="/dashboard">
      {manage && (
        <div className="grid grid-cols-3 gap-2">
          <LinkButton href="/sds/edit" size="sm">Add SDS</LinkButton>
          <LinkButton href="/sds/ingredients" size="sm" variant="secondary">Ingredients</LinkButton>
          <LinkButton href="/sds/import" size="sm" variant="secondary">Import</LinkButton>
        </div>
      )}
      {products.length === 0 ? <p className="text-sm text-muted px-1">No safety data sheets have been added.</p> : <SdsLibrary products={products} />}
    </SdsShell>
  );
}
