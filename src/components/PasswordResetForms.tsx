"use client";

import { useActionState } from "react";
import { requestPasswordResetAction, setPasswordWithTokenAction, type ResetFormState } from "@/lib/actions/password-reset";
import Field, { inputClass } from "@/components/ui/Field";
import Button from "@/components/ui/Button";

const initialState: ResetFormState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, initialState);

  if (state.sent) {
    return <p className="text-body text-fg">If that address has an active account, a reset link is on its way. It works for 30 minutes.</p>;
  }
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
      </Field>
      {state.error && <div className="text-label font-medium text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send Reset Link"}</Button>
    </form>
  );
}

export function SetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(setPasswordWithTokenAction.bind(null, token), initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="New Password (at least 8 characters)" htmlFor="password">
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
      </Field>
      <Field label="Repeat Password" htmlFor="confirm">
        <input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
      </Field>
      {state.error && <div className="text-label font-medium text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save and Sign In"}</Button>
    </form>
  );
}
