import { cx } from "./cx";

const control =
  "w-full rounded-control border border-line bg-card text-body text-fg placeholder:text-ink-400 transition outline-none " +
  "focus:border-focus focus:ring-4 focus:ring-brand-100 disabled:bg-sunken disabled:text-fg-secondary aria-invalid:border-bad-solid";

export function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-label font-semibold text-fg-secondary">{label}</label>
      {children}
      {error ? <p className="text-caption text-bad-fg">{error}</p> : hint && <p className="text-caption text-fg-muted">{hint}</p>}
    </div>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(control, "h-10 px-3", className)} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(control, "h-10 px-3", className)} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cx(control, "px-3 py-2.5", className)} />;
}
