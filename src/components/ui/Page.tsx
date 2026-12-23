import BackHeader from "@/components/BackHeader";
import LinkButton from "@/components/ui/LinkButton";

/**
 * The frame every signed-in screen shares: a phone title bar, and on desktop a
 * title with subtitle and actions above content that fills the width.
 */
export default function Page({
  title,
  subtitle,
  backHref,
  actions,
  badge,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  backHref: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title={title} backHref={backHref} hideDesktop />
      <div className="flex-1 w-full max-w-[1680px] mx-auto px-5 md:px-9 pt-4 md:pt-7 pb-28 md:pb-10 flex flex-col gap-3.5 md:gap-5">
        <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-6 md:pr-12">
          <div className="hidden md:block min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-[20px] font-bold text-text tracking-tight break-words">{title}</h1>
              {badge}
            </div>
            {subtitle && <div className="text-[13px] text-muted mt-0.5">{subtitle}</div>}
          </div>
          {actions && <div className="flex items-center gap-2 flex-wrap md:justify-end md:shrink-0">{actions}</div>}
        </header>
        {children}
      </div>
    </div>
  );
}

export function HeaderLink({ href, children, secondary = false }: { href: string; children: React.ReactNode; secondary?: boolean }) {
  return (
    <LinkButton href={href} size="sm" fullWidth={false} variant={secondary ? "secondary" : "primary"}>
      {children}
    </LinkButton>
  );
}

export function Panel({
  title,
  description,
  action,
  className = "",
  children,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`bg-white border border-border rounded-2xl shadow-card p-4 md:p-5 ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-text">{title}</h2>}
            {description && <p className="text-xs text-muted mt-0.5">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Summary figures across the top of a list. Desktop only. */
export function Stats({ children }: { children: React.ReactNode }) {
  return <div className="hidden md:flex md:gap-2.5">{children}</div>;
}
