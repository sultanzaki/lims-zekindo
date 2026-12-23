export default function PageHeader({
  eyebrow,
  title,
  description,
  badge,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-6">
      <div className="min-w-0">
        {eyebrow && <div className="text-caption font-semibold uppercase tracking-[0.14em] text-brand-700 mb-1">{eyebrow}</div>}
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-title font-bold text-ink-900 tracking-tight break-words">{title}</h1>
          {badge}
        </div>
        {description && <p className="text-body text-ink-500 mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </header>
  );
}
