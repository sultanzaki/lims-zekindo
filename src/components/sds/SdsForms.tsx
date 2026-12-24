"use client";

import { useActionState, useState } from "react";
import { attachSdsFileAction, importSdsAction, saveSdsAction, type SdsFormState, type SdsImportState } from "@/lib/actions/sds";
import Field, { inputClass, inputClassSm } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import { GHS, SDS_FAMILIES, SDS_KINDS, SDS_LANGUAGES } from "@/lib/sds";

export type SdsFormValues = {
  product: string;
  series: string;
  language: string;
  kind: string;
  revisionDate: string;
  supplier: string;
  signalWord: string;
  pictograms: string[];
  hCodes: string;
  pCodes: string;
  hStatements: string;
  unNumber: string;
  shippingName: string;
  transportClass: string;
  packingGroup: string;
  flashPoint: string;
  physicalState: string;
  properties: Record<string, string>;
  ingredients: { name: string; asWritten: string; cas: string; family: string; text: string }[];
};

const emptyIngredient = { name: "", asWritten: "", cas: "", family: "Other", text: "" };

export function SdsForm({ documentId, values }: { documentId: string | null; values: SdsFormValues }) {
  const [state, formAction, pending] = useActionState<SdsFormState, FormData>(saveSdsAction.bind(null, documentId), {});
  const [rows, setRows] = useState(() => values.ingredients.map((row, key) => ({ ...row, key })));

  const input = (name: string, label: string, value: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label} htmlFor={name}>
      <input id={name} name={name} defaultValue={value} className={inputClass} {...extra} />
    </Field>
  );
  const card = "bg-card border border-line rounded-card shadow-raise p-4 flex flex-col gap-4";

  return (
    // Cancelling the reset keeps what was typed when the server returns an error.
    <form action={formAction} onReset={(e) => e.preventDefault()} className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
      <div className={card}>
        <h2 className="text-body font-semibold text-fg">Document</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {input("product", "Product Name", values.product, { required: true })}
          {input("series", "Series", values.series)}
          <Field label="Language" htmlFor="language">
            <select id="language" name="language" defaultValue={values.language} className={inputClass}>
              {Object.entries(SDS_LANGUAGES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Document Type" htmlFor="kind">
            <select id="kind" name="kind" defaultValue={values.kind} className={inputClass}>
              {SDS_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </Field>
          {input("revisionDate", "Revision Date", values.revisionDate, { type: "date" })}
          {input("supplier", "Supplier", values.supplier)}
        </div>
        <Field label="PDF File (maximum 4 MB)" htmlFor="file">
          <input id="file" name="file" type="file" accept="application/pdf" className={inputClass} />
        </Field>
      </div>

      <div className={card}>
        <h2 className="text-body font-semibold text-fg">Hazard Identification</h2>
        <Field label="Signal Word" htmlFor="signalWord">
          <select id="signalWord" name="signalWord" defaultValue={values.signalWord} className={inputClass}>
            <option value="">None</option>
            <option value="Danger">Danger</option>
            <option value="Warning">Warning</option>
          </select>
        </Field>
        <fieldset>
          <legend className="text-label font-semibold text-fg mb-1.5">GHS Pictograms</legend>
          <div className="grid gap-1.5 sm:grid-cols-3">
            {Object.entries(GHS).map(([code, name]) => (
              <label key={code} className="flex items-center gap-2 text-body text-fg">
                <input type="checkbox" name="pictograms" value={code} defaultChecked={values.pictograms.includes(code)} />
                {code} {name}
              </label>
            ))}
          </div>
        </fieldset>
        {input("hCodes", "H Codes (separated by commas)", values.hCodes, { placeholder: "H302, H315" })}
        {input("pCodes", "P Codes (separated by commas)", values.pCodes, { placeholder: "P264, P280" })}
        <Field label="Hazard Statements" htmlFor="hStatements">
          <textarea id="hStatements" name="hStatements" rows={3} defaultValue={values.hStatements} className={inputClass} />
        </Field>
      </div>

      </div>

      <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
      <div className={card}>
        <h2 className="text-body font-semibold text-fg">Transport and Physical Properties</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {input("unNumber", "UN Number", values.unNumber)}
          {input("shippingName", "Proper Shipping Name", values.shippingName)}
          {input("transportClass", "Transport Class", values.transportClass)}
          {input("packingGroup", "Packing Group", values.packingGroup)}
          {input("flashPoint", "Flash Point", values.flashPoint)}
          {input("physicalState", "Physical State", values.physicalState)}
          {input("appearance", "Appearance", values.properties.appearance ?? "")}
          {input("odor", "Odour", values.properties.odor ?? "")}
          {input("ph", "pH", values.properties.ph ?? "")}
          {input("density", "Density", values.properties.density ?? "")}
          {input("viscosity", "Viscosity", values.properties.viscosity ?? "")}
          {input("solubility", "Water Solubility", values.properties.solubility ?? "")}
        </div>
      </div>

      <div className={card}>
        <h2 className="text-body font-semibold text-fg">Composition</h2>
        {rows.map((row) => (
          <div key={row.key} className="grid gap-2 sm:grid-cols-[1.4fr_1fr_0.9fr_0.9fr_auto] border-b border-line-soft pb-3">
            <input name="ingredientName" defaultValue={row.name} placeholder="Ingredient name" aria-label="Ingredient name" className={inputClassSm} />
            <input type="hidden" name="ingredientWritten" value={row.asWritten} />
            <input name="ingredientCas" defaultValue={row.cas} placeholder="CAS number" aria-label="CAS number" className={inputClassSm} />
            <select name="ingredientFamily" defaultValue={row.family} aria-label="Family" className={inputClassSm}>
              {SDS_FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            <input name="ingredientText" defaultValue={row.text} placeholder="e.g. 10 - 30" aria-label="Concentration" className={inputClassSm} />
            <button type="button" onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))} className="text-caption font-semibold text-bad-fg cursor-pointer">Remove</button>
          </div>
        ))}
        <button type="button" onClick={() => setRows((r) => [...r, { ...emptyIngredient, key: Math.max(-1, ...r.map((x) => x.key)) + 1 }])} className="self-start text-label font-semibold text-link cursor-pointer">
          Add ingredient
        </button>
      </div>

      </div>

      {state.error && <div className="text-label font-medium text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save SDS"}</Button>
    </form>
  );
}

export function SdsImportForm() {
  const [state, formAction, pending] = useActionState<SdsImportState, FormData>(importSdsAction, {});
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input name="file" type="file" accept="application/json,.json" required aria-label="Data file" className={inputClass} />
      {state.error && <div className="text-label font-medium text-bad-fg">{state.error}</div>}
      {state.message && <div className="text-label font-medium text-ok-fg">{state.message}</div>}
      <Button type="submit" disabled={pending}>{pending ? "Importing…" : "Import Data"}</Button>
    </form>
  );
}

export function SdsBulkFiles() {
  const [status, setStatus] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function upload(files: File[]) {
    setBusy(true);
    setProblems([]);
    let attached = 0;
    for (const [i, file] of files.entries()) {
      setStatus(`Uploading ${i + 1} of ${files.length}…`);
      const data = new FormData();
      data.set("file", file);
      try {
        const result = await attachSdsFileAction(data);
        if ("error" in result) setProblems((p) => [...p, `${file.name}: ${result.error}`]);
        else if (result.matched === 0) setProblems((p) => [...p, `${file.name}: no record is waiting for this file`]);
        else attached += result.matched;
      } catch {
        setProblems((p) => [...p, `${file.name}: upload failed`]);
      }
    }
    setStatus(`Finished. ${attached} records received their file.`);
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <input type="file" accept="application/pdf" multiple disabled={busy} aria-label="PDF files" onChange={(e) => upload(Array.from(e.target.files ?? []))} className={inputClass} />
      {status && <div className="text-label font-medium text-fg">{status}</div>}
      {problems.length > 0 && (
        <ul className="text-label text-bad-fg max-h-48 overflow-auto">
          {problems.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      )}
    </div>
  );
}
