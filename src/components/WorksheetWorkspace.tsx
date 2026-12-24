"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import WorksheetTable from "@/components/WorksheetTable";

const WorksheetEditor = dynamic(() => import("@/components/WorksheetEditor"), {
  ssr: false,
  loading: () => <p className="text-body text-fg-muted">Loading spreadsheet…</p>,
});

const DESKTOP = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DESKTOP);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export default function WorksheetWorkspace({
  testId,
  data,
  version,
  editable,
}: {
  testId: string;
  data: unknown;
  version: number;
  editable: boolean;
}) {
  const desktop = useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP).matches, () => false);

  if (editable && desktop) return <WorksheetEditor testId={testId} data={data} version={version} />;

  return (
    <div className="flex flex-col gap-3">
      {editable && <p className="text-label text-fg-muted">Editing the worksheet needs a desktop screen. This is a read-only view.</p>}
      <div className="bg-card border border-line rounded-control p-3 overflow-x-auto">
        <WorksheetTable data={data} />
      </div>
    </div>
  );
}
