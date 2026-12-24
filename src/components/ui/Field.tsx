// Same look as the inputs in components/ds/Field.
const control =
  "border border-line rounded-control text-fg bg-card w-full placeholder:text-ink-400 transition outline-none focus:border-focus focus:ring-4 focus:ring-brand-100";

export const inputClass = `${control} text-heading px-3 py-3 md:text-body md:py-2.5`;

export const inputClassSm = `${control} text-label px-3 py-2.5 md:py-2`;

export default function Field({
  label,
  htmlFor,
  hint,
  error,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label className="text-label font-semibold text-fg-secondary" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && !error && <div className="text-caption text-fg-muted">{hint}</div>}
      {error && <div className="text-caption text-bad-fg">{error}</div>}
    </div>
  );
}
