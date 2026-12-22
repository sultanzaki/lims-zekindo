"use server";

import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { flash } from "@/lib/flash";
import { canManageSds } from "@/lib/roles";
import { handleActionError } from "@/lib/userFacingError";
import { GHS, parseConcentration, SDS_FAMILIES, SDS_KINDS, SDS_LANGUAGES } from "@/lib/sds";
import { storeSdsPdf } from "@/lib/sds-files";

export type SdsFormState = { error?: string };
export type SdsImportState = { error?: string; message?: string };

const text = (v: unknown, max = 500) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const codes = (v: string) => [...new Set(v.split(/[,;\n]/).map((c) => c.trim().toUpperCase().replace(/\s/g, "")).filter(Boolean))].slice(0, 80);
const day = (v: unknown) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const date = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

export async function saveSdsAction(documentId: string | null, _prev: SdsFormState, formData: FormData): Promise<SdsFormState> {
  const user = await requireRole(canManageSds);
  const get = (name: string, max?: number) => text(formData.get(name), max);
  const product = get("product", 150)?.replace(/\s+/g, " ").toUpperCase();
  const language = String(formData.get("language"));
  const kind = String(formData.get("kind"));
  if (!product) return { error: "Please enter the product name." };
  if (!SDS_LANGUAGES[language] || !SDS_KINDS.includes(kind)) return { error: "Please choose the language and document type." };

  const parts = (name: string) => formData.getAll(name).map((v) => String(v).trim());
  const names = parts("ingredientName");
  const [written, cas, family, amount] = ["ingredientWritten", "ingredientCas", "ingredientFamily", "ingredientText"].map(parts);
  const ingredients = names.flatMap((name, i) =>
    name
      ? [{
          name: name.slice(0, 200),
          asWritten: written[i] || name,
          cas: cas[i] || null,
          family: SDS_FAMILIES.includes(family[i]) ? family[i] : "Other",
          text: amount[i] || null,
          ...parseConcentration(amount[i]),
          order: i,
        }]
      : []
  );

  const data = {
    product,
    series: get("series", 60),
    language,
    kind,
    revisionDate: day(formData.get("revisionDate")),
    supplier: get("supplier", 150),
    signalWord: ["Danger", "Warning"].includes(String(formData.get("signalWord"))) ? String(formData.get("signalWord")) : null,
    pictograms: formData.getAll("pictograms").map(String).filter((p) => GHS[p]),
    hCodes: codes(String(formData.get("hCodes") || "")),
    pCodes: codes(String(formData.get("pCodes") || "")),
    hStatements: get("hStatements", 4000),
    unNumber: get("unNumber", 20),
    shippingName: get("shippingName", 300),
    transportClass: get("transportClass", 20),
    packingGroup: get("packingGroup", 10),
    flashPoint: get("flashPoint", 80),
    physicalState: get("physicalState", 60),
    properties: Object.fromEntries(
      ["appearance", "odor", "ph", "density", "viscosity", "solubility"].flatMap((k) => (get(k, 200) ? [[k, get(k, 200)!]] : []))
    ),
    updatedBy: user.name,
  };

  let file: { storageKey: string; md5: string; fileSize: number; fileName: string } | undefined;
  const upload = formData.get("file");
  if (upload instanceof File && upload.size > 0) {
    try {
      const stored = await storeSdsPdf(upload);
      if ("error" in stored) return stored;
      file = { ...stored, fileName: upload.name.slice(0, 200) };
    } catch (e) {
      return handleActionError(e);
    }
  }

  let id = documentId;
  if (id) {
    const current = await prisma.sdsDocument.findUnique({ where: { id }, select: { properties: true } });
    if (!current) return { error: "This record no longer exists." };
    // Keep imported properties that the form does not show.
    const kept = Object.fromEntries(
      Object.entries((current.properties ?? {}) as Record<string, string>).filter(([k]) => ["boilingPoint", "meltingPoint", "imdgClass", "iataClass", "adrClass", "marinePollutant"].includes(k))
    );
    await prisma.sdsDocument.update({
      where: { id },
      data: { ...data, properties: { ...kept, ...data.properties }, ...file, ingredients: { deleteMany: {}, create: ingredients } },
    });
  } else {
    const created = await prisma.$transaction(async (tx) => {
      // A new revision replaces the current sheet of the same kind and language.
      await tx.sdsDocument.updateMany({ where: { product, language, kind, archived: false }, data: { archived: true } });
      return tx.sdsDocument.create({ data: { ...data, ...file, ingredients: { create: ingredients } } });
    });
    id = created.id;
  }

  await logAudit({ userId: user.id, action: documentId ? "sds.updated" : "sds.created", entityType: "SdsDocument", entityId: id, detail: `${product} ${kind} ${language}` });
  await flash("SDS saved");
  revalidatePath("/sds");
  redirect(`/sds/product?name=${encodeURIComponent(product)}`);
}

// Loads the cleaned data file. Records already present (same Drive link) are
// left alone, so running it twice adds nothing.
export async function importSdsAction(_prev: SdsImportState, formData: FormData): Promise<SdsImportState> {
  const user = await requireRole(canManageSds);
  const upload = formData.get("file");
  if (!(upload instanceof File) || upload.size === 0) return { error: "Please choose the data file." };
  if (upload.size > 4 * 1024 * 1024) return { error: "The file is larger than 4 MB." };

  type Row = Record<string, unknown> & { hazard?: Record<string, unknown>; properties?: Record<string, string>; ingredients?: Record<string, unknown>[] };
  let rows: Row[];
  try {
    const parsed = JSON.parse(await upload.text());
    if (!Array.isArray(parsed.documents)) throw new Error("shape");
    rows = parsed.documents;
  } catch {
    return { error: "This is not an SDS data file." };
  }

  try {
    const existing = new Set((await prisma.sdsDocument.findMany({ select: { driveUrl: true } })).map((d) => d.driveUrl));
    const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
    const num = (v: unknown) => (typeof v === "number" ? v : null);
    const fresh = rows.filter((r) => text(r.product) && !(r.driveUrl && existing.has(String(r.driveUrl))));
    const documents = fresh.map((r) => {
      const h = r.hazard ?? {};
      return {
        id: randomUUID(),
        product: text(r.product, 150)!,
        series: text(r.series),
        language: r.language === "ID" ? "ID" : "EN",
        kind: SDS_KINDS.includes(String(r.kind)) ? String(r.kind) : "Component",
        revisionDate: day(r.revisionDate),
        supplier: text(r.supplier),
        fileName: text(r.fileName),
        driveUrl: text(r.driveUrl, 1000)?.startsWith("https://") ? String(r.driveUrl) : null,
        md5: text(r.md5),
        fileSize: num(r.size),
        signalWord: text(h.signalWord),
        pictograms: list(h.pictograms),
        hCodes: list(h.hCodes),
        pCodes: list(h.pCodes),
        hStatements: text(h.hStatements, 4000),
        unNumber: text(h.unNumber),
        shippingName: text(h.shippingName),
        transportClass: text(h.transportClass),
        packingGroup: text(h.packingGroup),
        flashPoint: text(h.flashPoint),
        physicalState: text(h.physicalState),
        properties: r.properties ?? {},
        updatedBy: user.name,
      };
    });
    const ingredients = fresh.flatMap((r, i) =>
      (r.ingredients ?? []).map((x, order) => ({
        documentId: documents[i].id,
        name: text(x.name) ?? "Unnamed",
        asWritten: text(x.asWritten),
        cas: text(x.cas),
        family: SDS_FAMILIES.includes(String(x.family)) ? String(x.family) : "Other",
        text: text(x.text),
        min: num(x.min),
        max: num(x.max),
        order,
      }))
    );
    await prisma.$transaction([
      prisma.sdsDocument.createMany({ data: documents }),
      prisma.sdsIngredient.createMany({ data: ingredients }),
    ]);
    await logAudit({ userId: user.id, action: "sds.imported", entityType: "SdsDocument", entityId: "bulk", detail: `${documents.length} documents` });
    revalidatePath("/sds");
    return { message: `${documents.length} documents added, ${rows.length - documents.length} already present or skipped.` };
  } catch (e) {
    return handleActionError(e);
  }
}

// One file per request; matched to imported records by their checksum.
export async function attachSdsFileAction(formData: FormData): Promise<{ matched: number } | { error: string }> {
  const user = await requireRole(canManageSds);
  const upload = formData.get("file");
  if (!(upload instanceof File)) return { error: "No file." };
  try {
    const bytes = Buffer.from(await upload.arrayBuffer());
    const { createHash } = await import("crypto");
    const md5 = createHash("md5").update(bytes).digest("hex");
    const waiting = await prisma.sdsDocument.count({ where: { md5, storageKey: null } });
    if (waiting === 0) return { matched: 0 };
    const stored = await storeSdsPdf(upload);
    if ("error" in stored) return stored;
    const updated = await prisma.sdsDocument.updateMany({ where: { md5, storageKey: null }, data: { storageKey: stored.storageKey, updatedBy: user.name } });
    await logAudit({ userId: user.id, action: "sds.file_attached", entityType: "SdsDocument", entityId: md5, detail: upload.name });
    return { matched: updated.count };
  } catch (e) {
    return handleActionError(e);
  }
}
