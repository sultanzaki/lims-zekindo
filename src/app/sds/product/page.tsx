import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageSds } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import { productGaps, revealsComposition, SDS_LANGUAGES } from "@/lib/sds";
import Page from "@/components/ui/Page";
import RangeRows from "@/components/sds/Composition";
import { Pictograms, SignalWord } from "@/components/sds/Hazard";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Safety Data Sheet" };

const card = "bg-card border border-line rounded-card shadow-raise p-4";
const PROPERTY_LABELS: Record<string, string> = {
  appearance: "Appearance", odor: "Odour", ph: "pH", density: "Density", viscosity: "Viscosity", boilingPoint: "Boiling Point",
  meltingPoint: "Melting Point", solubility: "Water Solubility", imdgClass: "IMDG Class", iataClass: "IATA Class", adrClass: "ADR Class", marinePollutant: "Marine Pollutant",
};

export default async function SdsProductPage({ searchParams }: { searchParams: Promise<{ name?: string }> }) {
  const user = await requirePageUser();
  const { name } = await searchParams;
  const manage = canManageSds(user.accessRole);
  const documents = name
    ? await prisma.sdsDocument.findMany({
        where: { product: name },
        orderBy: [{ archived: "asc" }, { revisionDate: { sort: "desc", nulls: "last" } }],
        // Compositions never leave the server for roles that may not see them.
        include: { ingredients: { where: manage ? {} : { id: "" }, orderBy: { order: "asc" } } },
      })
    : [];
  if (!name || documents.length === 0) notFound();

  const current = documents.filter((d) => !d.archived);
  // The sheet with the most hazard detail describes the product on this page.
  const main = [...current].sort((a, b) => b.hCodes.length - a.hCodes.length || Number(b.language === "EN") - Number(a.language === "EN"))[0] ?? documents[0];
  const composition = [...current].sort((a, b) => b.ingredients.length - a.ingredients.length)[0]?.ingredients ?? [];
  const gaps = productGaps(current);
  const properties = Object.entries((main.properties ?? {}) as Record<string, string>).filter(([k]) => PROPERTY_LABELS[k]);
  const transport: [string, string | null][] = [
    ["UN Number", main.unNumber], ["Proper Shipping Name", main.shippingName], ["Transport Class", main.transportClass],
    ["Packing Group", main.packingGroup], ["Flash Point", main.flashPoint], ["Physical State", main.physicalState],
  ];

  return (
    <Page title={name} subtitle={[main.series, main.supplier].filter(Boolean).join(" · ")} backHref="/sds" badge={<SignalWord word={main.signalWord} />}>
      <div className="grid gap-3.5 md:gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
      <div className="flex flex-col gap-3.5 md:gap-5 min-w-0">
      <div className={`${card} flex flex-col gap-3`}>
        <div className="md:hidden flex justify-end"><SignalWord word={main.signalWord} /></div>
        <Pictograms codes={main.pictograms} withNames />
        {main.hStatements && (
          <ul className="list-disc pl-5 text-body text-fg">
            {main.hStatements.split(/\s*[|\n]\s*/).filter(Boolean).map((statement, i) => <li key={i}>{statement}</li>)}
          </ul>
        )}
        {(main.hCodes.length > 0 || main.pCodes.length > 0) ? (
          <div className="text-label text-fg-muted break-words">
            {main.hCodes.length > 0 && <div><b className="text-fg">Hazard codes:</b> {main.hCodes.join(", ")}</div>}
            {main.pCodes.length > 0 && <div className="mt-1"><b className="text-fg">Precautionary codes:</b> {main.pCodes.join(", ")}</div>}
          </div>
        ) : (
          <p className="text-label text-fg-muted">Hazard data has not been recorded for this product. Please consult the document.</p>
        )}
      </div>

      <div className={card}>
        <h2 className="text-body font-semibold text-fg mb-2">Documents</h2>
        {documents.map((d) => {
          const restricted = revealsComposition(d.kind) && !manage;
          return (
            <div key={d.id} className="flex items-center justify-between gap-3 py-2.5 border-t border-line-soft">
              <div className="min-w-0">
                <div className="text-body font-semibold text-fg">
                  {d.kind} · {SDS_LANGUAGES[d.language] ?? d.language}
                  {d.archived && <span className="text-fg-muted font-normal"> (superseded)</span>}
                </div>
                <div className="text-caption text-fg-muted">{d.revisionDate ? `Revised ${formatDate(d.revisionDate)}` : "Revision date not stated"}</div>
              </div>
              <div className="flex items-center gap-3 shrink-0 text-label font-semibold">
                {restricted ? (
                  <span className="text-fg-muted font-normal">Restricted</span>
                ) : d.storageKey ? (
                  <a href={`/sds/file/${d.id}`} target="_blank" rel="noreferrer" className="text-link">Open PDF</a>
                ) : d.driveUrl ? (
                  <a href={d.driveUrl} target="_blank" rel="noreferrer" className="text-link">Open in Drive</a>
                ) : (
                  <span className="text-fg-muted font-normal">No file</span>
                )}
                {manage && <Link href={`/sds/edit?id=${d.id}`} className="text-fg-muted">Edit</Link>}
              </div>
            </div>
          );
        })}
        {gaps.missing.length > 0 && <p className="text-label text-warn-fg pt-2 border-t border-line-soft">Not yet available: {gaps.missing.join(", ")}.</p>}
      </div>

      {manage && composition.length > 0 && (
        <div className={card}>
          <h2 className="text-body font-semibold text-fg">Composition</h2>
          <p className="text-label text-fg-muted mb-3">Concentrations as stated in the safety data sheet. Restricted information.</p>
          <RangeRows
            rows={[...composition]
              .sort((a, b) => (b.max ?? -1) - (a.max ?? -1))
              .map((i) => ({
                key: i.id,
                title: i.name,
                subtitle: [i.cas ?? "No CAS number", i.family, i.asWritten && i.asWritten.toLowerCase() !== i.name.toLowerCase() && `written as "${i.asWritten}"`].filter(Boolean).join(" · "),
                href: `/sds/ingredients?${i.cas ? `cas=${encodeURIComponent(i.cas)}` : `name=${encodeURIComponent(i.name)}`}`,
                text: i.text,
                min: i.min,
                max: i.max,
              }))}
          />
        </div>
      )}

      </div>
      <div className="flex flex-col gap-3.5 md:gap-5">
      {[["Transport Information", transport] as const, ["Physical and Chemical Properties", properties.map(([k, v]) => [PROPERTY_LABELS[k], v] as [string, string])] as const].map(
        ([title, rows]) =>
          rows.some(([, v]) => v) && (
            <div key={title} className={card}>
              <h2 className="text-body font-semibold text-fg mb-2">{title}</h2>
              <dl>
                {rows.filter(([, v]) => v).map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-1.5 border-t border-line-soft text-body">
                    <dt className="text-fg-muted">{label}</dt>
                    <dd className="text-fg font-medium text-right break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )
      )}
      </div>
      </div>
    </Page>
  );
}
