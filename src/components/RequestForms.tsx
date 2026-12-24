"use client";

import { useActionState } from "react";
import { submitTestRequestAction, replyTestRequestAction, decideTestRequestAction, type RequestFormState } from "@/lib/actions/test-requests";
import Field, { inputClass, inputClassSm } from "@/components/ui/Field";
import Button from "@/components/ui/Button";

const initialState: RequestFormState = {};

export function NewRequestForm({ renderedAt }: { renderedAt: number }) {
  const [state, formAction, pending] = useActionState(submitTestRequestAction, initialState);

  return (
    // React resets a form after its action; cancelling the reset keeps what was typed when the server returns an error.
    <form action={formAction} onReset={(e) => e.preventDefault()} className="flex flex-col gap-4 bg-card border border-line rounded-card shadow-raise p-5">
      <input type="hidden" name="t" value={renderedAt} />
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <input name="company_site" tabIndex={-1} autoComplete="off" />
      </div>

      <Field label="Your Name" htmlFor="name">
        <input id="name" name="name" required maxLength={100} className={inputClass} />
      </Field>
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" required maxLength={254} pattern="[^@\s]+@[^@\s]+\.[^@\s]+" className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone / WhatsApp (optional)" htmlFor="phone">
          <input id="phone" name="phone" maxLength={40} className={inputClass} />
        </Field>
        <Field label="Company or Unit (optional)" htmlFor="businessUnit">
          <input id="businessUnit" name="businessUnit" maxLength={100} className={inputClass} />
        </Field>
      </div>
      <Field label="Sample Name" htmlFor="sampleName">
        <input id="sampleName" name="sampleName" required maxLength={150} className={inputClass} />
      </Field>
      <Field label="Describe the sample and why it needs testing" htmlFor="description">
        <textarea id="description" name="description" required rows={4} maxLength={2000} className={inputClass} />
      </Field>
      <Field label="Tests you need" htmlFor="testsWanted">
        <textarea id="testsWanted" name="testsWanted" required rows={3} maxLength={1000} className={inputClass} />
      </Field>
      <Field label="Priority" htmlFor="priority">
        <select id="priority" name="priority" defaultValue="Routine" className={inputClass}>
          <option value="Routine">Routine</option>
          <option value="Urgent">Urgent</option>
        </select>
      </Field>

      {state.error && <div className="text-label font-medium text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send Request"}</Button>
    </form>
  );
}

export function ReplyRequestForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(replyTestRequestAction.bind(null, token), initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <Field label="Your answer" htmlFor="reply">
        <textarea id="reply" name="reply" required rows={4} maxLength={2000} className={inputClass} />
      </Field>
      {state.error && <div className="text-label font-medium text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send Answer"}</Button>
    </form>
  );
}

export function TriageForm({ requestId }: { requestId: string }) {
  const [state, formAction, pending] = useActionState(decideTestRequestAction.bind(null, requestId), initialState);

  return (
    <form action={formAction} onReset={(e) => e.preventDefault()} className="flex flex-col gap-2">
      <textarea
        name="note"
        rows={2}
        maxLength={1000}
        aria-label="Message to requestor"
        placeholder="Message to the requestor (needed to ask for information or decline)"
        className={inputClassSm}
      />
      {state.error && <div className="text-label text-bad-fg">{state.error}</div>}
      <div className="flex gap-2">
        <Button name="decision" value="info" variant="secondary" size="sm" disabled={pending}>Ask for info</Button>
        <Button name="decision" value="reject" variant="outlineDanger" size="sm" disabled={pending}>Decline</Button>
      </div>
    </form>
  );
}
