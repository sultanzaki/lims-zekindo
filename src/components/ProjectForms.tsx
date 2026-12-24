"use client";

import { useActionState } from "react";
import {
  addProjectSampleAction,
  createProjectAction,
  setProjectStatusAction,
  updateProjectAction,
  type ProjectFormState,
} from "@/lib/actions/projects";
import Field, { inputClass, inputClassSm } from "@/components/ui/Field";
import Button from "@/components/ui/Button";

const initialState: ProjectFormState = {};

type Person = { id: string; name: string };

export function ProjectDetailsForm({
  people,
  project,
}: {
  people: Person[];
  project?: { id: string; name: string; objective: string; targetDate: string; memberIds: string[] };
}) {
  const action = project ? updateProjectAction.bind(null, project.id) : createProjectAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    // Cancelling the reset keeps what was typed when the server returns an error.
    <form action={formAction} onReset={(e) => e.preventDefault()} className="flex flex-col gap-4">
      <Field label="Project Name" htmlFor="name">
        <input id="name" name="name" required maxLength={150} defaultValue={project?.name} className={inputClass} />
      </Field>
      <Field label="Objective" htmlFor="objective">
        <textarea id="objective" name="objective" required rows={3} maxLength={2000} defaultValue={project?.objective} className={inputClass} />
      </Field>
      <Field label="Target Date (optional)" htmlFor="targetDate">
        <input id="targetDate" name="targetDate" type="date" defaultValue={project?.targetDate} className={inputClass} />
      </Field>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-label font-semibold text-fg mb-1.5">Members</legend>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {people.map((p) => (
            <label key={p.id} className="flex items-center gap-2 text-body text-fg">
              <input type="checkbox" name="memberIds" value={p.id} defaultChecked={project?.memberIds.includes(p.id)} />
              {p.name}
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <div className="text-label font-medium text-bad-fg">{state.error}</div>}
      <Button type="submit" disabled={pending}>{project ? "Save Changes" : "Create Project"}</Button>
    </form>
  );
}

export function AddSampleForm({ projectId, samples }: { projectId: string; samples: { id: string; label: string }[] }) {
  const [state, formAction, pending] = useActionState(addProjectSampleAction.bind(null, projectId), initialState);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <select name="sampleId" defaultValue="" required aria-label="Sample to add" className={`${inputClassSm} flex-1 min-w-0`}>
          <option value="" disabled>Add an existing sample…</option>
          {samples.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
        <Button type="submit" size="sm" fullWidth={false} disabled={pending}>Add</Button>
      </div>
      {state.error && <div className="text-label text-bad-fg">{state.error}</div>}
    </form>
  );
}

export function ProjectStatusForm({ projectId, done, conclusion }: { projectId: string; done: boolean; conclusion: string }) {
  const [state, formAction, pending] = useActionState(setProjectStatusAction.bind(null, projectId), initialState);

  return (
    <form action={formAction} onReset={(e) => e.preventDefault()} className="flex flex-col gap-2">
      <input type="hidden" name="status" value={done ? "Active" : "Done"} />
      {!done && (
        <textarea name="conclusion" rows={4} maxLength={4000} defaultValue={conclusion} aria-label="Conclusion" placeholder="Final conclusion of the project" className={inputClassSm} />
      )}
      {state.error && <div className="text-label text-bad-fg">{state.error}</div>}
      <Button type="submit" size="sm" variant={done ? "secondary" : "success"} disabled={pending}>
        {done ? "Reopen Project" : "Close Project"}
      </Button>
    </form>
  );
}
