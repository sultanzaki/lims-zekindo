"use client";

import { useActionState } from "react";
import { addTestReadingAction, deleteTestReadingAction, type FormState } from "@/lib/actions/samples";
import { inputClassSm } from "@/components/ui/Field";
import SectionLabel from "@/components/ui/SectionLabel";
import Button from "@/components/ui/Button";
import { formatDateTime } from "@/lib/format";

type Reading = {
  id: string;
  intervalLabel: string | null;
  replicateIndex: number | null;
  value: string;
  note: string | null;
  enteredBy: string;
  takenAt: Date;
};

const initialState: FormState = {};

export default function TestReadingsPanel({
  sampleId,
  testId,
  unit,
  intervalPlan,
  replicateCount,
  readings,
}: {
  sampleId: string;
  testId: string;
  unit: string;
  intervalPlan: string | null;
  replicateCount: number | null;
  readings: Reading[];
}) {
  const boundAdd = addTestReadingAction.bind(null, sampleId, testId);
  const [state, formAction, pending] = useActionState(boundAdd, initialState);
  const checkpoints = intervalPlan ? intervalPlan.split(",") : [];

  const numericValues = readings
    .map((r) => Number(r.value))
    .filter((n) => Number.isFinite(n));
  const suggestedAverage =
    numericValues.length > 0
      ? (numericValues.reduce((sum, n) => sum + n, 0) / numericValues.length).toFixed(2)
      : null;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <SectionLabel className="mb-2">
          Readings {readings.length > 0 && `(${readings.length})`}
        </SectionLabel>

        {readings.length === 0 ? (
          <div className="text-label text-fg-muted border border-dashed border-line rounded-control p-3 text-center">
            No readings recorded yet — add the first one below.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {readings.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 bg-card border border-line rounded-control px-3 py-2 text-label">
                <div className="flex flex-col gap-0.5">
                  <div className="font-semibold text-fg">
                    {r.value} {unit}
                    {r.replicateIndex && <span className="text-fg-muted font-normal"> · Rep {r.replicateIndex}</span>}
                    {r.intervalLabel && <span className="text-fg-muted font-normal"> · {r.intervalLabel}</span>}
                  </div>
                  <div className="text-caption text-fg-muted">
                    {r.enteredBy} · {formatDateTime(r.takenAt)}
                  </div>
                  {r.note && <div className="text-caption text-fg-muted">{r.note}</div>}
                </div>
                <form action={deleteTestReadingAction.bind(null, sampleId, testId, r.id)}>
                  <button type="submit" className="text-caption font-semibold text-bad-fg cursor-pointer shrink-0">
                    Remove
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </div>

      <form action={formAction} className="flex flex-col gap-2 bg-card border border-line rounded-control p-3">
        <div className="text-caption font-semibold text-fg">New Reading</div>
        <div className="grid grid-cols-2 gap-2">
          {checkpoints.length > 0 && (
            <select name="intervalLabel" required className={inputClassSm}>
              <option value="" disabled>Checkpoint…</option>
              {checkpoints.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
          {replicateCount && replicateCount > 1 && (
            <select name="replicateIndex" required className={inputClassSm}>
              <option value="" disabled>Replicate…</option>
              {Array.from({ length: replicateCount }).map((_, i) => (
                <option key={i} value={i + 1}>Replicate {i + 1}</option>
              ))}
            </select>
          )}
          <input
            name="value"
            placeholder={`Value${unit ? ` (${unit})` : ""}`}
            required
            className={`${inputClassSm} ${checkpoints.length === 0 && (!replicateCount || replicateCount <= 1) ? "col-span-2" : ""}`}
          />
        </div>
        <input name="note" placeholder="Note (optional)" className={inputClassSm} />
        {state.error && <div className="text-caption text-bad-fg">{state.error}</div>}
        <Button type="submit" disabled={pending} variant="secondary" size="sm">
          {pending ? "Adding…" : "Add Reading"}
        </Button>
      </form>

      {suggestedAverage && (
        <div className="text-caption text-fg-muted">
          Suggested average of {numericValues.length} numeric reading{numericValues.length > 1 ? "s" : ""}:{" "}
          <span className="font-semibold text-fg">{suggestedAverage} {unit}</span> — enter the final reported result below.
        </div>
      )}
    </div>
  );
}
