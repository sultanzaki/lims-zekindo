"use client";

import { useState } from "react";
import { cx } from "./cx";

export default function Tabs({ tabs }: { tabs: { id: string; label: string; count?: number; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  return (
    <div>
      <div role="tablist" className="flex gap-1 rounded-control bg-ink-100 p-1 w-fit max-w-full overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === active}
            onClick={() => setActive(t.id)}
            className={cx(
              "rounded-lg px-3.5 py-1.5 text-label font-semibold whitespace-nowrap cursor-pointer transition",
              t.id === active ? "bg-ink-0 text-ink-900 shadow-raise" : "text-ink-600 hover:text-ink-900"
            )}
          >
            {t.label}
            {t.count !== undefined && <span className="ml-1.5 text-ink-500 tabular-nums">{t.count}</span>}
          </button>
        ))}
      </div>
      <div className="pt-4">{tabs.find((t) => t.id === active)?.content}</div>
    </div>
  );
}
