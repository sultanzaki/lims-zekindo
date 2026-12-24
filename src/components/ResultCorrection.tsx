"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { correctTestResultAction, type FormState } from "@/lib/actions/samples";

// Inline correction control for an already-submitted test result. Shown to
// supervisors/QA/admins only (see callers). The previous value is snapshotted
// server-side (Test.previousResult) and the change is audit-logged, so a
// corrected COA always has a trail — this exists for genuine transcription
// fixes, not for re-running the analysis (that path is reject → recollection).
export default function ResultCorrection({
  sampleId,
  testId,
  currentResult,
  previousResult,
  correctedAt,
  correctedByName,
}: {
  sampleId: string;
  testId: string;
  currentResult: string | null;
  previousResult: string | null;
  correctedAt: Date | null;
  correctedByName: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(currentResult ?? "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (currentResult == null) return null; // only correct results that exist

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim() || !reason.trim()) return;
    setSaving(true);
    setError("");
    const fd = new FormData();
    fd.set("sampleId", sampleId);
    fd.set("testId", testId);
    fd.set("result", value.trim());
    fd.set("reason", reason.trim());
    const res = (await correctTestResultAction({}, fd)) as FormState;
    setSaving(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="border-t border-line-soft">
      {correctedAt && (
        <div className="px-[15px] pt-2.5 text-caption text-fg-muted">
          Corrected {correctedAt.toLocaleString()} by {correctedByName ?? "staff"}
          {previousResult != null && <> — previous value {previousResult}</>}
        </div>
      )}
      <div className="px-[15px] py-2.5 flex items-center justify-between gap-2">
        <span className="text-caption font-semibold text-warn-fg uppercase tracking-wide">
          Published result — correct only genuine transcription errors
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-label font-semibold text-link px-3 py-1.5 rounded-full border border-brand-500/30 hover:bg-brand-100 transition-colors cursor-pointer shrink-0"
        >
          {open ? "Cancel" : "Correct result"}
        </button>
      </div>
      {open && (
        <form onSubmit={submit} className="px-[15px] pb-3.5 flex flex-col gap-2">
          <label className="text-caption font-semibold text-fg" htmlFor={`correct-val-${testId}`}>
            Corrected value
          </label>
          <input
            id={`correct-val-${testId}`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="border border-line rounded-control px-3 py-2 text-body text-fg w-full"
          />
          <label className="text-caption font-semibold text-fg" htmlFor={`correct-reason-${testId}`}>
            Reason (required, shown in audit trail)
          </label>
          <textarea
            id={`correct-reason-${testId}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            placeholder="e.g. Typo in transcription — original result was 0.15"
            className="border border-line rounded-control px-3 py-2 text-body text-fg w-full resize-none"
          />
          {error && <div className="text-label text-bad-fg">{error}</div>}
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving || !value.trim() || !reason.trim()}
              className="text-body font-semibold px-4 py-2 rounded-control bg-action text-action-fg hover:bg-action-hover disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {saving ? "Saving…" : "Save correction"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
