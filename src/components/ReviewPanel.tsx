"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/lib/actions/samples";
import Button from "@/components/ui/Button";
import { inputClassSm } from "@/components/ui/Field";

const initialState: FormState = {};

export default function ReviewPanel({
  title,
  body,
  canAct,
  approveAction,
  rejectAction,
  approveLabel,
  manualTests = [],
}: {
  title: string;
  body: string;
  canAct: boolean;
  approveAction: (prevState: FormState, formData: FormData) => Promise<FormState>;
  rejectAction: (prevState: FormState, formData: FormData) => Promise<FormState>;
  approveLabel: string;
  // Tests the Supervisor has to judge by hand before endorsing.
  manualTests?: { id: string; name: string }[];
}) {
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [verdicts, setVerdicts] = useState<Record<string, string>>({});
  const [conclusion, setConclusion] = useState("");
  const [approveState, approveFormAction, approvePending] = useActionState(approveAction, initialState);
  const [rejectState, rejectFormAction, rejectPending] = useActionState(rejectAction, initialState);

  return (
    <div className="flex flex-col gap-3 bg-warning-bg border border-warning/30 rounded-[18px] p-4">
      <div>
        <div className="text-[13px] font-semibold text-warning-dark">{title}</div>
        <div className="text-xs text-warning-dark mt-0.5">{body}</div>
      </div>
      {canAct ? (
        <>
          {manualTests.length > 0 && (
            <div className="flex flex-col gap-2 pb-3 border-b border-warning/30">
              {manualTests.map((t) => (
                <label key={t.id} className="flex items-center justify-between gap-3 text-xs font-semibold text-warning-dark">
                  <span>{t.name}</span>
                  <select
                    value={verdicts[t.id] ?? ""}
                    onChange={(e) => setVerdicts((v) => ({ ...v, [t.id]: e.target.value }))}
                    className={`${inputClassSm} border-warning/40 w-40`}
                  >
                    <option value="" disabled>Verdict…</option>
                    <option value="Pass">Pass</option>
                    <option value="Fail">Fail</option>
                    <option value="Info">Informative</option>
                  </select>
                </label>
              ))}
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-warning-dark">
                Conclusion (printed on the certificate)
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={conclusion}
                  onChange={(e) => setConclusion(e.target.value)}
                  className={`${inputClassSm} border-warning/40 font-normal`}
                />
              </label>
            </div>
          )}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-warning-dark" htmlFor="review-reason">
              Reason (required to reject)
            </label>
            <textarea
              id="review-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="What didn't meet spec, or why recollection is needed…"
              className={`${inputClassSm} border-warning/40 resize-none`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-warning-dark" htmlFor="review-password">
              Enter your password to sign this decision
            </label>
            <input
              type="password"
              id="review-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClassSm} border-warning/40`}
            />
          </div>
          {(approveState.error || rejectState.error) && (
            <div className="text-xs text-danger">{approveState.error || rejectState.error}</div>
          )}
          <div className="flex gap-2.5">
            <form action={rejectFormAction} className="flex-1">
              <input type="hidden" name="password" value={password} />
              <input type="hidden" name="reason" value={reason} />
              <Button variant="outlineDanger" size="sm" disabled={rejectPending || approvePending}>
                {rejectPending ? "Signing…" : "Reject"}
              </Button>
            </form>
            <form action={approveFormAction} className="flex-1">
              <input type="hidden" name="password" value={password} />
              {manualTests.map((t) => (
                <input key={t.id} type="hidden" name={`verdict:${t.id}`} value={verdicts[t.id] ?? ""} />
              ))}
              <input type="hidden" name="conclusion" value={conclusion} />
              <Button variant="success" size="sm" disabled={approvePending || rejectPending}>
                {approvePending ? "Signing…" : approveLabel}
              </Button>
            </form>
          </div>
        </>
      ) : (
        <div className="text-xs text-warning-dark italic">Waiting on a reviewer with permission to act.</div>
      )}
    </div>
  );
}
