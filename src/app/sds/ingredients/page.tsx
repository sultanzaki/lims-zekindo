import StatChip from "@/components/ui/StatChip";
import { Stats } from "@/components/ui/Page";
import { Bars, InsightRow, Widget } from "@/components/insights/widgets";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageSds } from "@/lib/roles";
import { inputClassSm } from "@/components/ui/Field";
import SdsShell from "@/components/sds/SdsShell";
import RangeRows, { type RangeRow } from "@/components/sds/Composition";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ingredients" };

const card = "bg-card border border-line rounded-card shadow-raise p-4";

export default async function IngredientsPage({ searchParams }: { searchParams: Promise<{ cas?: string; name?: string; q?: string }> }) {
  const user = await requirePageUser();
  if (!canManageSds(user.accessRole)) redirect("/sds");
  const { cas, name, q = "" } = await searchParams;
  const current = { document: { archived: false } };

  if (cas || name) {
    const uses = await prisma.sdsIngredient.findMany({
      where: { ...current, ...(cas ? { cas } : { name, cas: null }) },
      include: { document: { select: { product: true } } },
    });
    // One row per product: its highest stated content.
    const byProduct = new Map<string, (typeof uses)[number]>();
    for (const u of uses) {
      const seen = byProduct.get(u.document.product);
      if (!seen || (u.max ?? -1) > (seen.max ?? -1)) byProduct.set(u.document.product, u);
    }
    const rows: RangeRow[] = [...byProduct]
      .sort((a, b) => (b[1].max ?? -1) - (a[1].max ?? -1) || (b[1].min ?? -1) - (a[1].min ?? -1) || a[0].localeCompare(b[0]))
      .map(([product, u]) => ({ key: product, title: product, href: `/sds/product?name=${encodeURIComponent(product)}`, text: u.text, min: u.min, max: u.max }));
    const title = uses[0]?.name ?? name ?? cas!;

    return (
      <SdsShell title={title} backHref="/sds/ingredients">
        <div className={card}>
          <h2 className="text-body font-semibold text-fg">Products Containing {title}</h2>
          <p className="text-label text-fg-muted mb-3">
            {cas ? `CAS ${cas} · ` : ""}{rows.length} product{rows.length === 1 ? "" : "s"}, ordered from the highest content
          </p>
          <RangeRows rows={rows} />
        </div>
      </SdsShell>
    );
  }

  const all = await prisma.sdsIngredient.findMany({ where: current, select: { name: true, cas: true, document: { select: { product: true } } } });
  const families = await prisma.sdsIngredient.groupBy({ by: ["family"], where: current, _count: { _all: true }, orderBy: { _count: { family: "desc" } }, take: 6 });
  const groups = new Map<string, { name: string; cas: string | null; products: Set<string> }>();
  for (const i of all) {
    const key = i.cas ?? `name:${i.name}`;
    const g = groups.get(key) ?? { name: i.name, cas: i.cas, products: new Set<string>() };
    g.products.add(i.document.product);
    groups.set(key, g);
  }
  const needle = q.trim().toLowerCase();
  const found = [...groups.values()]
    .filter((g) => !needle || g.name.toLowerCase().includes(needle) || g.cas?.includes(needle))
    .sort((a, b) => b.products.size - a.products.size || a.name.localeCompare(b.name));

  return (
    <SdsShell title="Ingredients" backHref="/sds">
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search by ingredient name or CAS number" aria-label="Search ingredients" className={`${inputClassSm} flex-1`} />
        <button type="submit" className="text-label font-semibold text-link px-3 cursor-pointer">Search</button>
      </form>
      <Stats>
        <StatChip label="Ingredients" value={groups.size} />
        <StatChip label="With a CAS number" value={[...groups.values()].filter((g) => g.cas).length} dotColor="var(--color-ok-solid)" />
        <StatChip label="Used by one product only" value={[...groups.values()].filter((g) => g.products.size === 1).length} dotColor="var(--color-warn-accent)" />
      </Stats>
      <InsightRow>
        <Widget title="Most used ingredients">
          <Bars rows={[...groups.values()].sort((a, b) => b.products.size - a.products.size).slice(0, 6).map((g) => ({ label: g.name, value: g.products.size }))} />
        </Widget>
        <Widget title="Ingredient entries by family">
          <Bars rows={families.map((f) => ({ label: f.family, value: f._count._all }))} />
        </Widget>
      </InsightRow>
      <div className={card}>
        <p className="text-label text-fg-muted pb-2">{found.length} ingredient{found.length === 1 ? "" : "s"}</p>
        {found.slice(0, 100).map((g) => (
          <Link
            key={g.cas ?? g.name}
            href={`/sds/ingredients?${g.cas ? `cas=${encodeURIComponent(g.cas)}` : `name=${encodeURIComponent(g.name)}`}`}
            className="flex justify-between gap-3 py-2.5 border-t border-line-soft"
          >
            <span className="min-w-0">
              <span className="block text-body font-semibold text-fg break-words">{g.name}</span>
              <span className="block text-caption text-fg-muted">{g.cas ?? "No CAS number"}</span>
            </span>
            <span className="text-label text-fg-muted whitespace-nowrap">{g.products.size} product{g.products.size === 1 ? "" : "s"}</span>
          </Link>
        ))}
        {found.length > 100 && <p className="text-label text-fg-muted pt-2 border-t border-line-soft">Only the first 100 are listed. Please narrow the search.</p>}
      </div>
    </SdsShell>
  );
}
