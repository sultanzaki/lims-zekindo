"use client";

import { useEffect, useRef, useState } from "react";
import { createUniver, LocaleType, mergeLocales } from "@univerjs/presets";
import { UniverSheetsCorePreset } from "@univerjs/preset-sheets-core";
import enUS from "@univerjs/preset-sheets-core/locales/en-US";
import "@univerjs/preset-sheets-core/lib/index.css";
import { saveWorksheetAction } from "@/lib/actions/worksheet";
import Button from "@/components/ui/Button";

type Api = ReturnType<typeof createUniver>["univerAPI"];

export default function WorksheetEditor({ testId, data, version }: { testId: string; data: unknown; version: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api | null>(null);
  const versionRef = useRef(version);
  const changesRef = useRef(0);
  // Read once: a refreshed server payload must not rebuild the sheet under the user.
  const initialData = useRef(data);
  const [dirty, setDirty] = useState(false);
  const [hasSaved, setHasSaved] = useState(version > 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // Univer needs a fresh node per instance (React may mount effects twice).
    const el = document.createElement("div");
    el.style.height = "100%";
    host.appendChild(el);
    const { univer, univerAPI } = createUniver({
      locale: LocaleType.EN_US,
      locales: { [LocaleType.EN_US]: mergeLocales(enUS) },
      presets: [UniverSheetsCorePreset({ container: el })],
    });
    univerAPI.createWorkbook((initialData.current ?? {}) as Parameters<Api["createWorkbook"]>[0]);
    apiRef.current = univerAPI;

    let listener: { dispose: () => void } | undefined;
    // Start watching after the initial load has settled.
    const timer = setTimeout(() => {
      listener = univerAPI.addEvent(univerAPI.Event.CommandExecuted, (command) => {
        if (command.id.startsWith("sheet.mutation.")) {
          changesRef.current += 1;
          setDirty(true);
        }
      });
    }, 1500);

    return () => {
      clearTimeout(timer);
      listener?.dispose();
      apiRef.current = null;
      setTimeout(() => {
        univer.dispose();
        el.remove();
      }, 0);
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    // In-app links don't fire beforeunload.
    const guardLinks = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest("a[href]");
      if (link && !window.confirm("Leave without saving the worksheet?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guardLinks, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", guardLinks, true);
    };
  }, [dirty]);

  async function save() {
    const workbook = apiRef.current?.getActiveWorkbook();
    if (!workbook) return;
    setSaving(true);
    setError(null);
    try {
      // Commit a cell that is still being typed in.
      await workbook.endEditingAsync(true);
      const changes = changesRef.current;
      const result = await saveWorksheetAction(testId, JSON.stringify(workbook.save()), versionRef.current);
      if ("error" in result) {
        setError(result.error);
      } else {
        versionRef.current = result.version;
        setHasSaved(true);
        if (changes === changesRef.current) setDirty(false);
      }
    } catch {
      setError("Could not save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 flex-1 min-h-0">
      <div className="flex items-center justify-end gap-3">
        {error && <span className="text-label text-bad-fg mr-auto">{error}</span>}
        <span className="text-label text-fg-muted">{dirty ? "Unsaved changes" : hasSaved ? "Saved" : "Not saved yet"}</span>
        <div className="w-40">
          <Button type="button" size="sm" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save worksheet"}
          </Button>
        </div>
      </div>
      <div ref={hostRef} className="flex-1 min-h-0 bg-card border border-line rounded-control overflow-hidden" />
    </div>
  );
}
