"use client";

import { useActionState } from "react";
import { changePasswordAction, type ChangePasswordState } from "@/lib/actions/auth";
import Field, { inputClass } from "@/components/ui/Field";
import Button from "@/components/ui/Button";

const initialState: ChangePasswordState = {};

export default function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState);

  if (state.success) {
    return (
      <div className="text-body font-medium text-ok-fg bg-ok-bg border border-ok-solid/30 rounded-card p-4">
        Password updated. Use your new password next time you sign in.
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <PasswordField label="Current Password" name="currentPassword" />
      <PasswordField label="New Password" name="newPassword" />
      <PasswordField label="Confirm New Password" name="confirmPassword" />
      {state.error && <div className="text-label font-medium text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending}>
        {pending ? "Updating…" : "Update Password"}
      </Button>
    </form>
  );
}

function PasswordField({ label, name }: { label: string; name: string }) {
  return (
    <Field label={label} htmlFor={name}>
      <input
        id={name}
        name={name}
        type="password"
        required
        autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
        className={inputClass}
      />
    </Field>
  );
}
