"use client";

import { useEffect, useState } from "react";

export default function Toaster() {
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);

  useEffect(() => {
    let hide: ReturnType<typeof setTimeout>;
    // Server actions can't call into the page, so watch for their cookie.
    const poll = setInterval(() => {
      const match = document.cookie.match(/(?:^|; )flash=([^;]+)/);
      if (!match) return;
      document.cookie = "flash=; path=/; max-age=0";
      setToast({ message: decodeURIComponent(match[1]), id: Date.now() });
      clearTimeout(hide);
      hide = setTimeout(() => setToast(null), 3200);
    }, 250);
    return () => {
      clearInterval(poll);
      clearTimeout(hide);
    };
  }, []);

  return (
    <div role="status" aria-live="polite" className="no-print fixed top-3 inset-x-0 z-[60] flex justify-center px-4 pointer-events-none">
      {toast && (
        <div key={toast.id} className="toast flex items-center gap-2.5 rounded-full bg-card border border-line pl-2.5 pr-4 py-2 shadow-[0_10px_30px_rgba(16,42,58,0.18)] text-body font-semibold text-fg">
          <span className="w-6 h-6 rounded-full bg-ok-solid flex items-center justify-center shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-action-fg)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <path className="toast-check" d="M5 13l4 4L19 7" />
            </svg>
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
