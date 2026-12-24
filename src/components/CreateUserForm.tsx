"use client";

import { useActionState } from "react";
import { createUserAction, type FormState } from "@/lib/actions/admin-users";
import { ACCESS_ROLES, ROLE_LABELS } from "@/lib/roles";
import { inputClassSm } from "@/components/ui/Field";
import Button from "@/components/ui/Button";

const initialState: FormState = {};

export default function CreateUserForm() {
  const [state, formAction, pending] = useActionState(createUserAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 bg-card border border-line rounded-card shadow-raise p-4">
      <div className="text-body font-semibold text-fg">Add User</div>
      <div className="grid grid-cols-2 gap-2.5">
        <MiniField label="Full Name" name="name" placeholder="Andi Wijaya" />
        <MiniField label="Employee ID" name="employeeId" placeholder="EMP-2099" />
        <MiniField label="Email" name="email" placeholder="a.name@lab.local" type="email" />
        <MiniField label="Job Title" name="role" placeholder="Lab Technician" />
        <MiniField label="Section" name="section" placeholder="Microbiology" />
        <div className="flex flex-col gap-1">
          <label className="text-caption font-semibold text-fg">Access Role</label>
          <select name="accessRole" defaultValue="TECHNICIAN" className={inputClassSm}>
            {ACCESS_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {state.error && <div className="text-label font-medium text-bad-fg">{state.error}</div>}
      {state.invited && (
        <div className="text-label font-medium text-ok-fg bg-ok-bg border border-ok-solid/30 rounded-control p-3">
          User created. An invitation was emailed to <strong>{state.invited}</strong> (the link works for 3 days; after that they can use Forgot password).
        </div>
      )}
      {state.tempPassword && (
        <div className="text-label font-medium text-ok-fg bg-ok-bg border border-ok-solid/30 rounded-control p-3">
          User created. Temporary password (share with them once, they should change it):{" "}
          <strong>{state.tempPassword}</strong>
        </div>
      )}

      <Button type="submit" disabled={pending} size="sm">
        {pending ? "Creating…" : "Create User"}
      </Button>
    </form>
  );
}

function MiniField({ label, name, placeholder, type = "text" }: { label: string; name: string; placeholder: string; type?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-caption font-semibold text-fg">{label}</label>
      <input name={name} type={type} placeholder={placeholder} className={inputClassSm} />
    </div>
  );
}
