// Shared, framework-free helpers for the SDS library.
export const SDS_LANGUAGES = { EN: "English", ID: "Indonesian" } as Record<string, string>;
export const SDS_KINDS = ["Component", "Non Component", "Customer specific"];
export const SDS_FAMILIES = ["Acid", "Base", "Biocide", "Colorant", "Inorganic salt", "Polymer", "Silicone", "Solvent", "Surfactant", "Other"];

export const GHS: Record<string, string> = {
  GHS01: "Explosive",
  GHS02: "Flammable",
  GHS03: "Oxidising",
  GHS04: "Compressed gas",
  GHS05: "Corrosive",
  GHS06: "Toxic",
  GHS07: "Harmful",
  GHS08: "Health hazard",
  GHS09: "Environmental hazard",
};

export const STALE_AFTER_MS = 3 * 365 * 24 * 60 * 60 * 1000;

/** A sheet that lists the composition is restricted to those who may see it. */
export const revealsComposition = (kind: string) => kind !== "Non Component";

export function parseConcentration(text: string | null | undefined): { min: number | null; max: number | null } {
  const none = { min: null, max: null };
  if (!text) return none;
  const t = text.replace(/,/g, ".").replace(/%/g, "");
  const n = (t.match(/\d+(\.\d+)?/g) ?? []).map(Number);
  if (n.length === 0 || n.length > 2 || Math.max(...n) > 100) return none;
  if (n.length === 2) return { min: Math.min(...n), max: Math.max(...n) };
  if (/[<≤]/.test(t)) return { min: 0, max: n[0] };
  if (/[>≥]/.test(t)) return { min: n[0], max: 100 };
  return { min: n[0], max: n[0] };
}

export type ProductGaps = { missing: string[]; undated: number; stale: number };

export function productGaps(docs: { language: string; kind: string; revisionDate: Date | null }[], now = Date.now()): ProductGaps {
  const missing: string[] = [];
  for (const kind of ["Component", "Non Component"]) {
    for (const language of ["EN", "ID"]) {
      if (!docs.some((d) => d.kind === kind && d.language === language)) missing.push(`${kind} ${language}`);
    }
  }
  return {
    missing,
    undated: docs.filter((d) => !d.revisionDate).length,
    stale: docs.filter((d) => d.revisionDate && now - d.revisionDate.getTime() > STALE_AFTER_MS).length,
  };
}
