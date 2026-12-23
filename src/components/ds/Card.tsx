import { cx } from "./cx";

export default function Card({
  title,
  description,
  action,
  flush = false,
  className,
  children,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  /** No inner padding, for tables that run to the edges. */
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cx("bg-ink-0 border border-ink-200/70 rounded-card shadow-raise min-w-0", !flush && "p-5", className)}>
      {(title || action) && (
        <header className={cx("flex items-start justify-between gap-3", flush ? "px-5 pt-5 pb-3" : "mb-4")}>
          <div className="min-w-0">
            {title && <h2 className="text-heading font-semibold text-ink-900">{title}</h2>}
            {description && <p className="text-label text-ink-500 mt-0.5">{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
