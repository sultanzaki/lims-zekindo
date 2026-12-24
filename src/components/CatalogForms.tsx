"use client";

import { useActionState, useMemo, useState } from "react";
import { createSampleTypeAction, createTestCatalogAction, createBusinessUnitAction, createTestPanelAction, type FormState } from "@/lib/actions/catalog";
import { useRepeatableRows } from "@/lib/useRepeatableRows";
import { inputClassSm } from "@/components/ui/Field";
import Button from "@/components/ui/Button";

const initialState: FormState = {};

export function CreateSampleTypeForm() {
  const [state, formAction, pending] = useActionState(createSampleTypeAction, initialState);
  const { ids, addRow, removeRow } = useRepeatableRows();
  return (
    <form action={formAction} className="flex flex-col gap-2.5 bg-card border border-line rounded-card shadow-raise p-4">
      <div className="text-body font-semibold text-fg">Add Sample Type</div>
      {ids.map((id, i) => (
        <div key={id} className="flex flex-col gap-2.5">
          {i > 0 && <div className="border-t border-line-soft pt-2.5" />}
          <div className="flex items-center gap-2">
            <input name="name" placeholder="e.g. Total Plate Count" required className={`${inputClassSm} flex-1`} />
            {ids.length > 1 && (
              <button type="button" onClick={() => removeRow(id)} className="text-label font-semibold text-bad-fg cursor-pointer shrink-0">
                Remove
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-caption text-fg-muted">Target TAT (hours)</label>
              <input name="targetTatHours" type="number" defaultValue={48} min={1} className={inputClassSm} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-caption text-fg-muted">Retention (days)</label>
              <input name="retentionDays" type="number" defaultValue={30} min={1} className={inputClassSm} />
            </div>
          </div>
        </div>
      ))}
      <button type="button" onClick={addRow} className="self-start text-label font-semibold text-link cursor-pointer">
        + Add another
      </button>
      {state.error && <div className="text-label text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending} size="sm">
        {pending ? "Adding…" : ids.length > 1 ? `Add ${ids.length} Sample Types` : "Add Sample Type"}
      </Button>
    </form>
  );
}

type ResultType = "NUMERIC" | "CATEGORICAL" | "TEXT";
type NumericMode = "lte" | "gte" | "range" | "target" | "info";

export function CreateTestCatalogForm({ sampleTypes }: { sampleTypes: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(createTestCatalogAction, initialState);
  const [resultMode, setResultMode] = useState<"SINGLE" | "MULTI">("SINGLE");
  const [resultType, setResultType] = useState<ResultType>("NUMERIC");
  const [numericMode, setNumericMode] = useState<NumericMode>("lte");

  return (
    <form action={formAction} className="flex flex-col gap-2.5 bg-card border border-line rounded-card shadow-raise p-4">
      <div className="text-body font-semibold text-fg">Add Test Definition</div>
      <select name="sampleTypeId" required defaultValue="" className={inputClassSm}>
        <option value="" disabled>Sample type…</option>
        {sampleTypes.map((t) => (
          <option key={t.id} value={t.id}>{t.name}</option>
        ))}
      </select>
      <input name="name" placeholder="Test name" required className={inputClassSm} />
      <input name="unit" placeholder="Unit (e.g. CFU/g) — optional" className={inputClassSm} />
      <input name="method" placeholder="Method / SOP reference (optional)" className={inputClassSm} />

      <div className="flex flex-col gap-1.5 pt-1.5 border-t border-line-soft">
        <label className="text-caption text-fg-muted">Result Type</label>
        <select
          name="resultType"
          value={resultType}
          onChange={(e) => setResultType(e.target.value as ResultType)}
          className={inputClassSm}
        >
          <option value="NUMERIC">Numeric — a measured value against a limit</option>
          <option value="CATEGORICAL">Categorical — pick from a fixed list</option>
          <option value="TEXT">Text — descriptive, no pass/fail</option>
        </select>
      </div>

      {resultType === "NUMERIC" && (
        <div className="flex flex-col gap-2.5">
          <select
            name="numericMode"
            value={numericMode}
            onChange={(e) => setNumericMode(e.target.value as NumericMode)}
            className={inputClassSm}
          >
            <option value="lte">At most (≤ limit)</option>
            <option value="gte">At least (≥ limit)</option>
            <option value="range">Between a min and a max</option>
            <option value="target">Target value ± tolerance</option>
            <option value="info">Recorded only — no pass/fail limit</option>
          </select>

          {(numericMode === "lte" || numericMode === "gte") && (
            <input name="numericLimit" type="number" step="any" placeholder="Limit (e.g. 100)" required className={inputClassSm} />
          )}
          {numericMode === "range" && (
            <div className="grid grid-cols-2 gap-2.5">
              <input name="numericMin" type="number" step="any" placeholder="Min (e.g. 6.5)" required className={inputClassSm} />
              <input name="numericMax" type="number" step="any" placeholder="Max (e.g. 8.5)" required className={inputClassSm} />
            </div>
          )}
          {numericMode === "target" && (
            <div className="grid grid-cols-2 gap-2.5">
              <input name="numericTarget" type="number" step="any" placeholder="Target (e.g. 500)" required className={inputClassSm} />
              <input name="numericTolerance" type="number" step="any" min={0} placeholder="± tolerance (e.g. 2)" required className={inputClassSm} />
            </div>
          )}
        </div>
      )}

      {resultType === "CATEGORICAL" && (
        <div className="flex flex-col gap-2.5">
          <input name="categoricalOptions" placeholder="Options, comma-separated (e.g. Negative,Positive)" required className={inputClassSm} />
          <input
            name="categoricalPassOptions"
            placeholder="Which pass? (e.g. Negative)"
            required
            className={inputClassSm}
          />
          <label className="flex items-center gap-2 text-caption text-fg-muted">
            <input name="categoricalOrdered" type="checkbox" className="w-3.5 h-3.5" />
            Options are an ordered scale (pass = up to the listed level)
          </label>
        </div>
      )}

      {resultType === "TEXT" && (
        <label className="flex items-center gap-2 text-caption text-fg-muted">
          <input name="requiresAttachment" type="checkbox" className="w-3.5 h-3.5" />
          Requires a photo/file attachment
        </label>
      )}

      <label className="flex items-start gap-2 text-caption text-fg-muted">
        <input name="manualVerdict" type="checkbox" className="w-3.5 h-3.5 mt-px" />
        <span>Manual verdict: the Supervisor decides Pass, Fail or Informative instead of the spec limit</span>
      </label>

      <div className="flex flex-col gap-1.5 pt-1.5 border-t border-line-soft">
        <label className="text-caption text-fg-muted">Result Mode</label>
        <select
          name="resultMode"
          value={resultMode}
          onChange={(e) => setResultMode(e.target.value as "SINGLE" | "MULTI")}
          className={inputClassSm}
        >
          <option value="SINGLE">Single result</option>
          <option value="MULTI">Multiple readings (replicate / interval)</option>
        </select>
      </div>

      {resultMode === "MULTI" && (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1">
            <label className="text-caption text-fg-muted">Replicates (e.g. 2 = duplo)</label>
            <input name="replicateCount" type="number" min={2} placeholder="e.g. 3" className={inputClassSm} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-caption text-fg-muted">Interval plan (comma-separated)</label>
            <input name="intervalPlan" placeholder="e.g. 24h,48h,72h" className={inputClassSm} />
          </div>
        </div>
      )}

      {state.error && <div className="text-label text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending} size="sm">
        {pending ? "Adding…" : "Add Test"}
      </Button>
    </form>
  );
}

export function CreateBusinessUnitForm() {
  const [state, formAction, pending] = useActionState(createBusinessUnitAction, initialState);
  const { ids, addRow, removeRow } = useRepeatableRows();
  return (
    <form action={formAction} className="flex flex-col gap-2.5 bg-card border border-line rounded-card shadow-raise p-4">
      <div className="text-body font-semibold text-fg">Add Business Unit</div>
      {ids.map((id) => (
        <div key={id} className="flex items-center gap-2">
          <input name="name" placeholder="e.g. Marketing, R&D, Production" required className={`${inputClassSm} flex-1`} />
          {ids.length > 1 && (
            <button type="button" onClick={() => removeRow(id)} className="text-label font-semibold text-bad-fg cursor-pointer shrink-0">
              Remove
            </button>
          )}
        </div>
      ))}
      <button type="button" onClick={addRow} className="self-start text-label font-semibold text-link cursor-pointer">
        + Add another
      </button>
      {state.error && <div className="text-label text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending} size="sm">
        {pending ? "Adding…" : ids.length > 1 ? `Add ${ids.length} Business Units` : "Add Business Unit"}
      </Button>
    </form>
  );
}

type PanelTestOption = { id: string; name: string; spec: string; sampleTypeName: string };

// A quick-add preset: pick a name and check off which tests belong to it —
// used at sample creation to add a whole group of tests in one click
// instead of picking each one individually.
export function CreateTestPanelForm({ tests }: { tests: PanelTestOption[] }) {
  const [state, formAction, pending] = useActionState(createTestPanelAction, initialState);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tests;
    return tests.filter((t) => t.name.toLowerCase().includes(q) || t.sampleTypeName.toLowerCase().includes(q));
  }, [tests, search]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <form action={formAction} className="flex flex-col gap-2.5 bg-card border border-line rounded-card shadow-raise p-4">
      <div className="text-body font-semibold text-fg">Add Test Panel</div>
      <input name="name" placeholder="e.g. Full Micro Panel" required className={inputClassSm} />
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search tests to include…"
        className={inputClassSm}
      />
      <div className="flex flex-col gap-1 max-h-[220px] overflow-y-auto border border-line-soft rounded-control p-2">
        {filtered.map((t) => (
          <label key={t.id} className="flex items-center gap-2 text-label py-1 cursor-pointer">
            <input
              type="checkbox"
              checked={selected.has(t.id)}
              onChange={() => toggle(t.id)}
              className="w-3.5 h-3.5 shrink-0"
            />
            <span className="text-fg font-medium">{t.name}</span>
            <span className="text-fg-muted">· {t.sampleTypeName}</span>
          </label>
        ))}
        {filtered.length === 0 && <div className="text-label text-fg-muted px-1 py-2">No tests match your search.</div>}
      </div>
      {/*
        Rendered unconditionally for every selected id (not just the
        currently-filtered checkboxes above) — a checkbox scrolled out of
        the search filter would otherwise unmount and drop its value from
        the submitted FormData.
      */}
      {Array.from(selected).map((id) => (
        <input key={id} type="hidden" name="testCatalogIds" value={id} />
      ))}
      <div className="text-caption text-fg-muted">{selected.size} test{selected.size === 1 ? "" : "s"} selected</div>
      {state.error && <div className="text-label text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending || selected.size === 0} size="sm">
        {pending ? "Adding…" : "Add Test Panel"}
      </Button>
    </form>
  );
}
