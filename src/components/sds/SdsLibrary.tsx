"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { inputClassSm } from "@/components/ui/Field";
import { Pictograms, SignalWord } from "@/components/sds/Hazard";
import { GHS } from "@/lib/sds";

export type ProductRow = {
  product: string;
  series: string | null;
  signalWord: string | null;
  pictograms: string[];
  documents: number;
  missing: string[];
  undated: number;
  stale: number;
};

const PAGE = 50;

export default function SdsLibrary({ products }: { products: ProductRow[] }) {
  const [query, setQuery] = useState("");
  const [pictogram, setPictogram] = useState("");
  const [attention, setAttention] = useState("");
  const [shown, setShown] = useState(PAGE);

  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!q || p.product.toLowerCase().includes(q)) &&
        (!pictogram || p.pictograms.includes(pictogram)) &&
        (!attention || (attention === "missing" ? p.missing.length > 0 : attention === "undated" ? p.undated > 0 : p.stale > 0))
    );
  }, [products, query, pictogram, attention]);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} placeholder="Search by product name" aria-label="Search products" className={inputClassSm} />
        <select value={pictogram} onChange={(e) => { setPictogram(e.target.value); setShown(PAGE); }} aria-label="Hazard" className={inputClassSm}>
          <option value="">All hazards</option>
          {Object.entries(GHS).map(([code, name]) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
        <select value={attention} onChange={(e) => { setAttention(e.target.value); setShown(PAGE); }} aria-label="Document status" className={inputClassSm}>
          <option value="">All document statuses</option>
          <option value="missing">Incomplete documents</option>
          <option value="undated">Missing revision date</option>
          <option value="stale">Older than three years</option>
        </select>
      </div>
      <p className="text-xs text-muted px-1">{found.length} of {products.length} products</p>
      {found.slice(0, shown).map((p) => (
        <Link key={p.product} href={`/sds/product?name=${encodeURIComponent(p.product)}`} className="bg-white border border-border rounded-2xl shadow-card p-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex flex-col gap-1">
            <div className="text-sm font-semibold text-text break-words">{p.product}</div>
            <div className="text-[11px] text-muted">
              {[p.series, `${p.documents} document${p.documents === 1 ? "" : "s"}`, p.missing.length > 0 && `${p.missing.length} missing`, p.undated > 0 && "no revision date", p.stale > 0 && "over three years old"].filter(Boolean).join(" · ")}
            </div>
            <Pictograms codes={p.pictograms} />
          </div>
          <SignalWord word={p.signalWord} />
        </Link>
      ))}
      {found.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + PAGE)} className="text-xs font-semibold text-primary py-2 cursor-pointer">Show more</button>
      )}
    </div>
  );
}
