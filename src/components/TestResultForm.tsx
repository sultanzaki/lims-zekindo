"use client";

import { useState } from "react";
import { useActionState } from "react";
import { submitTestResultAction, type FormState } from "@/lib/actions/samples";
import { parseSpecLimit, parseVerdict, parseOptionList, type ResultTypeConfig } from "@/lib/spec";
import { WORKSHEET_RESULT } from "@/lib/worksheet";
import Field, { inputClass } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import { FlaskSpinner } from "@/components/FlaskMascot";

const initialState: FormState = {};

const QUALITATIVE_PAIRS: Record<string, [string, string]> = {
  negative: ["Negative", "Positive"],
  "no growth": ["No Growth", "Growth Detected"],
};

// Legacy-only inference (rows created before structured result types existed):
// byte-for-byte the same lookup this form has always used.
function qualitativeOptionsFor(spec: string): [string, string] | null {
  const limit = parseSpecLimit(spec);
  if (!limit || limit.kind !== "exact") return null;
  return QUALITATIVE_PAIRS[limit.value.toLowerCase()] ?? [limit.value, "Fail"];
}

export default function TestResultForm({
  sampleId,
  testId,
  unit,
  spec,
  isMulti = false,
  resultConfig,
  manual = false,
  hasWorksheet = false,
}: {
  sampleId: string;
  testId: string;
  unit: string;
  spec: string;
  isMulti?: boolean;
  resultConfig: ResultTypeConfig;
  manual?: boolean;
  hasWorksheet?: boolean;
}) {
  const [state, formAction, pending] = useActionState(submitTestResultAction, initialState);
  const [result, setResult] = useState("");

  const isCategorical = resultConfig.resultType === "CATEGORICAL";
  const isText = resultConfig.resultType === "TEXT";

  // Only applies on the legacy path (resultType === null) — a structured
  // NUMERIC test never hits this, it always gets the plain numeric input.
  const qualitative = !resultConfig.resultType ? qualitativeOptionsFor(spec) : null;
  const categoricalOptions = isCategorical ? parseOptionList(resultConfig.categoricalOptions) : [];

  const verdict = manual ? null : parseVerdict({ ...resultConfig, spec }, result || null);
  const liveBorder = verdict === "Fail" ? "var(--color-bad-solid)" : verdict === "Pass" ? "var(--color-ok-solid)" : "var(--color-line)";
  const liveVerdictBg = verdict === "Fail" ? "var(--color-bad-bg)" : "var(--color-ok-bg)";
  const liveVerdictColor = verdict === "Fail" ? "var(--color-bad-fg)" : "var(--color-ok-fg)";
  const liveVerdictLabel = verdict === "Fail" ? "Out of spec" : "In spec";

  const belowLimit = result.startsWith("<");

  function handleNumberChange(raw: string) {
    // Keep only digits, a comma or a single decimal point; the "<" (below
    // detection limit) prefix is toggled separately since a numeric
    // keyboard has no key for it. A comma is accepted as the decimal
    // separator (common in Indonesian lab entry) and normalized to a dot
    // before storing — the backend's spec parser already handles both.
    let v = raw.replace(/[^0-9.,]/g, "").replace(/,/g, ".");
    const firstDot = v.indexOf(".");
    if (firstDot !== -1) v = v.slice(0, firstDot + 1) + v.slice(firstDot + 1).replace(/\./g, "");
    setResult((belowLimit ? "<" : "") + v);
  }

  function toggleBelowLimit() {
    setResult((r) => (r.startsWith("<") ? r.slice(1) : "<" + r));
  }

  return (
    <form action={formAction} className="flex-1 flex flex-col">
      <input type="hidden" name="sampleId" value={sampleId} />
      <input type="hidden" name="testId" value={testId} />
      <input type="hidden" name="result" value={result} />

      <div className="px-5 md:px-8 pt-4.5 flex flex-col gap-3.5 md:max-w-[640px] md:w-full">
        <div
          className="bg-card border-[1.5px] rounded-card px-4 py-4 flex items-center justify-between gap-3 transition-colors duration-200"
          style={{ borderColor: liveBorder }}
        >
          <div className="min-w-0 flex-1">
            <div className="text-caption text-fg-muted tracking-wide uppercase font-semibold">
              {isMulti ? "Final reported value" : "Measured value"}
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              {isText ? (
                <span className="text-body text-fg-muted">Enter the observation below</span>
              ) : qualitative || isCategorical ? (
                <span
                  className="text-display font-bold font-mono-data leading-none"
                  style={{ color: result ? "var(--color-fg)" : "var(--color-line-strong)" }}
                >
                  {result || "—"}
                </span>
              ) : (
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="—"
                  value={result}
                  onChange={(e) => handleNumberChange(e.target.value)}
                  className="field-plain text-display font-bold font-mono-data leading-none w-full min-w-0 bg-transparent border-none outline-none p-0 placeholder:text-line-strong"
                  style={{ color: "var(--color-fg)" }}
                />
              )}
              {unit && !isText && <span className="text-body text-fg-muted font-medium shrink-0">{unit}</span>}
            </div>
          </div>
          {verdict && (
            <span
              className="text-body font-bold px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0"
              style={{ background: liveVerdictBg, color: liveVerdictColor }}
            >
              {liveVerdictLabel}
            </span>
          )}
        </div>

        {isText ? (
          <Field label="Result" htmlFor="result-text">
            <textarea
              id="result-text"
              rows={4}
              value={result}
              onChange={(e) => setResult(e.target.value)}
              placeholder="Describe the observation…"
              className={`${inputClass} resize-none`}
            />
          </Field>
        ) : isCategorical ? (
          <div className="flex flex-wrap gap-2.5">
            {categoricalOptions.map((opt) => {
              const active = result === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setResult(opt)}
                  className="text-center text-body font-semibold px-4 py-3.5 rounded-control border-[1.5px] cursor-pointer min-h-[50px] transition-colors duration-150"
                  style={{
                    background: active ? "var(--color-brand-500)" : "var(--color-card)",
                    color: active ? "var(--color-action-fg)" : "var(--color-fg-secondary)",
                    borderColor: active ? "var(--color-brand-500)" : "var(--color-line)",
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : qualitative ? (
          <div className="flex gap-2.5">
            {qualitative.map((opt) => {
              const active = result === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setResult(opt)}
                  className="flex-1 text-center text-body font-semibold px-2 py-3.5 rounded-control border-[1.5px] cursor-pointer min-h-[50px] transition-colors duration-150"
                  style={{
                    background: active ? "var(--color-brand-500)" : "var(--color-card)",
                    color: active ? "var(--color-action-fg)" : "var(--color-fg-secondary)",
                    borderColor: active ? "var(--color-brand-500)" : "var(--color-line)",
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={toggleBelowLimit}
            className="self-start text-body font-semibold px-3.5 py-2 rounded-full border-[1.5px] cursor-pointer transition-colors duration-150"
            style={{
              background: belowLimit ? "var(--color-brand-500)" : "var(--color-card)",
              color: belowLimit ? "var(--color-action-fg)" : "var(--color-fg-secondary)",
              borderColor: belowLimit ? "var(--color-brand-500)" : "var(--color-line)",
            }}
          >
            {belowLimit ? "✓ " : ""}Below detection limit (&lt;)
          </button>
        )}

        {manual && hasWorksheet && (
          <button
            type="button"
            onClick={() => setResult(WORKSHEET_RESULT)}
            className="self-start text-body font-semibold text-link cursor-pointer"
          >
            Use the worksheet as the result
          </button>
        )}

        <Field label="Notes (optional)" htmlFor="notes">
          <textarea
            id="notes"
            name="notes"
            rows={3}
            placeholder="Observations, deviations…"
            className={`${inputClass} resize-none`}
          />
        </Field>
      </div>

      <div className="px-5 pb-28 md:pb-7 pt-3 mt-auto">
        {state.error && <div className="text-label font-medium text-bad-fg mb-3">{state.error}</div>}
        <Button type="submit" disabled={pending || !result}>
          {pending ? (
            <span className="inline-flex items-center gap-2 justify-center">
              <FlaskSpinner size={16} /> Submitting…
            </span>
          ) : (
            "Submit for QA Review"
          )}
        </Button>
      </div>
    </form>
  );
}
