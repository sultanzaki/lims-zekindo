import { cx } from "./cx";

const control =
  "w-full rounded-control border border-ink-200 bg-ink-0 text-body text-ink-900 placeholder:text-ink-400 transition outline-none " +
  "focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:bg-ink-100 disabled:text-ink-600 aria-invalid:border-bad-solid";

export function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-label font-semibold text-ink-700">{label}</label>
      {children}
      {error ? <p className="text-caption text-bad-fg">{error}</p> : hint && <p className="text-caption text-ink-500">{hint}</p>}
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
