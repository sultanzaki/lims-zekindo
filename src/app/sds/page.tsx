import Page, { HeaderLink, Panel, Stats } from "@/components/ui/Page";
import StatChip from "@/components/ui/StatChip";
import EmptyState from "@/components/ui/EmptyState";
import { Bars, InsightRow, Widget } from "@/components/insights/widgets";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageSds } from "@/lib/roles";
import { GHS, productGaps } from "@/lib/sds";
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

  const count = (values: string[]) => {
    const map = new Map<string, number>();
    for (const v of values) map.set(v, (map.get(v) ?? 0) + 1);
    return [...map].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
  };

  return (
    <Page
      title="SDS Library"
      subtitle={`${products.length} products · ${documents.length} current documents`}
      backHref="/dashboard"
      actions={
        manage && (
          <>
            <HeaderLink href="/sds/ingredients" secondary>Ingredients</HeaderLink>
            <HeaderLink href="/sds/import" secondary>Import</HeaderLink>
            <HeaderLink href="/sds/edit">Add SDS</HeaderLink>
          </>
        )
      }
    >
      {products.length === 0 ? (
        <Panel>
          <EmptyState>No safety data sheets have been added.</EmptyState>
        </Panel>
      ) : (
        <>
          <Stats>
            <StatChip label="Products" value={products.length} />
            <StatChip label="Signal word Danger" value={products.filter((p) => p.signalWord === "Danger").length} dotColor="var(--color-bad-solid)" />
            <StatChip label="Signal word Warning" value={products.filter((p) => p.signalWord === "Warning").length} dotColor="var(--color-warn-accent)" />
            <StatChip label="Incomplete documents" value={products.filter((p) => p.missing.length > 0).length} dotColor="var(--color-warn-fg)" />
            <StatChip label="Missing revision date" value={products.filter((p) => p.undated > 0).length} dotColor="var(--color-fg-secondary)" />
          </Stats>
          <InsightRow>
            <Widget title="Products by hazard">
              <Bars rows={count(products.flatMap((p) => p.pictograms)).slice(0, 6).map((r) => ({ ...r, label: GHS[r.label] ?? r.label }))} />
            </Widget>
            <Widget title="Products missing a document">
              <Bars rows={count(products.flatMap((p) => p.missing)).map((r) => ({ ...r, label: r.label.replace(" EN", ", English").replace(" ID", ", Indonesian") }))} empty="Every product is complete." />
            </Widget>
            <Widget title="Products by series">
              <Bars rows={count(products.map((p) => p.series ?? "No series")).slice(0, 6)} />
            </Widget>
          </InsightRow>
          <SdsLibrary products={products} />
        </>
      )}
    </Page>
  );
}
