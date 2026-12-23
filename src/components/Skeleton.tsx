export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`skeleton-shimmer rounded-lg ${className}`} />;
}

/** The waiting state of every signed-in page: a title bar and a few rows. */
export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-page-bg md:pl-[var(--sidebar-w)]" aria-busy="true">
      <div className="h-16 bg-white border-b border-border-soft px-5 md:px-8 flex items-center">
        <SkeletonBlock className="h-5 w-44" />
      </div>
      <div className="skeleton-delay px-5 md:px-8 py-4 flex flex-col gap-3 md:max-w-[880px]">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-2.5 bg-white border border-border rounded-2xl p-3.5">
            <div className="flex-1 flex flex-col gap-1.5">
              <SkeletonBlock className="h-3.5 w-28" />
              <SkeletonBlock className="h-3 w-40" />
            </div>
            <SkeletonBlock className="h-5 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
