"use client";

import { useMemo, useState } from "react";
import { CreateSampleTypeForm, CreateTestCatalogForm, CreateTestPanelForm } from "@/components/CatalogForms";
import StatChip from "@/components/ui/StatChip";
import Modal from "@/components/ui/Modal";
import { setSampleTypeActiveAction, setTestCatalogActiveAction, setTestPanelActiveAction } from "@/lib/actions/catalog";

export type TestRow = {
  id: string;
  name: string;
  spec: string;
  active: boolean;
  resultMode: string;
  replicateCount: number | null;
  intervalPlan: string | null;
  resultType: string | null;
};

export type SampleTypeRow = {
  id: string;
  name: string;
  active: boolean;
  targetTatHours: number;
  retentionDays: number;
  tests: TestRow[];
};

export type TestPanelRow = {
  id: string;
  name: string;
  active: boolean;
  testNames: string[];
};

export default function SampleTestCatalogClient({
  insights,
  sampleTypes,
  testPanels,
}: {
  insights?: React.ReactNode;
  sampleTypes: SampleTypeRow[];
  testPanels: TestPanelRow[];
}) {
  const [search, setSearch] = useState("");
  const [panelFormOpen, setPanelFormOpen] = useState(false);

  const panelTestOptions = useMemo(
    () =>
      sampleTypes.flatMap((st) =>
        st.tests.filter((t) => t.active).map((t) => ({ id: t.id, name: t.name, spec: t.spec, sampleTypeName: st.name }))
      ),
    [sampleTypes]
  );
  const [sampleTypeFormOpen, setSampleTypeFormOpen] = useState(false);
  const [testFormOpen, setTestFormOpen] = useState(false);

  const stats = useMemo(() => {
    const totalTests = sampleTypes.reduce((sum, st) => sum + st.tests.length, 0);
    const activeTests = sampleTypes.reduce((sum, st) => sum + st.tests.filter((t) => t.active).length, 0);
    const inactiveTypes = sampleTypes.filter((st) => !st.active).length;
    return { totalTests, activeTests, inactiveTypes };
  }, [sampleTypes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sampleTypes;
    return sampleTypes.filter(
      (st) => st.name.toLowerCase().includes(q) || st.tests.some((t) => t.name.toLowerCase().includes(q))
    );
  }, [sampleTypes, search]);

  return (
    <div className="flex-1 px-5 md:px-9 pt-4.5 md:pt-7 pb-7 md:pb-9 flex flex-col gap-4 md:gap-5 md:max-w-[1680px] md:w-full md:mx-auto">
      {/* Desktop header + toolbar */}
      <div className="hidden md:flex md:items-start md:justify-between md:gap-6 md:pr-10">
        <div>
          <div className="text-title font-bold text-fg tracking-tight">Sample &amp; Test Catalog</div>
          <div className="text-body text-fg-muted mt-0.5">
            {sampleTypes.length} sample types &middot; {stats.totalTests} tests defined
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 h-[38px] px-3 rounded-control bg-card border border-line w-[220px]">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-ink-400)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sample types or tests…"
              className="border-none bg-transparent text-body text-fg flex-1 outline-none placeholder:text-ink-400 min-w-0"
            />
          </div>
          <button
            type="button"
            onClick={() => setTestFormOpen(true)}
            className="flex items-center gap-1.5 h-[38px] px-4 rounded-control bg-card border border-line text-body font-semibold text-link cursor-pointer whitespace-nowrap"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Test
          </button>
          <button
            type="button"
            onClick={() => setPanelFormOpen(true)}
            className="flex items-center gap-1.5 h-[38px] px-4 rounded-control bg-card border border-line text-body font-semibold text-link cursor-pointer whitespace-nowrap"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Panel
          </button>
          <button
            type="button"
            onClick={() => setSampleTypeFormOpen(true)}
            className="flex items-center gap-1.5 h-[38px] px-4 rounded-control bg-action text-action-fg text-body font-semibold shadow-raise cursor-pointer whitespace-nowrap"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Sample Type
          </button>
        </div>
      </div>

      <Modal open={sampleTypeFormOpen} onClose={() => setSampleTypeFormOpen(false)} title="Add Sample Type">
        <CreateSampleTypeForm />
      </Modal>
      <Modal open={testFormOpen} onClose={() => setTestFormOpen(false)} title="Add Test Definition">
        <CreateTestCatalogForm sampleTypes={sampleTypes.map((s) => ({ id: s.id, name: s.name }))} />
      </Modal>
      <Modal open={panelFormOpen} onClose={() => setPanelFormOpen(false)} title="Add Test Panel">
        <CreateTestPanelForm tests={panelTestOptions} />
      </Modal>

      {/* Mobile: always-visible create forms (unchanged) */}
      <div className="flex flex-col gap-4 md:hidden">
        <CreateSampleTypeForm />
        <CreateTestCatalogForm sampleTypes={sampleTypes.map((s) => ({ id: s.id, name: s.name }))} />
        <CreateTestPanelForm tests={panelTestOptions} />
      </div>

      {/* Desktop stat strip */}
      <div className="hidden md:flex md:gap-2.5">
        <StatChip label="Sample types" value={sampleTypes.length} />
        <StatChip label="Total tests" value={stats.totalTests} />
        <StatChip label="Active tests" value={stats.activeTests} dotColor="var(--color-ok-solid)" />
        <StatChip label="Inactive types" value={stats.inactiveTypes} dotColor="var(--color-bad-solid)" />
        <StatChip label="Test panels" value={testPanels.length} />
      </div>

      {insights}

      {/* Test Panels */}
      {testPanels.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="text-body font-semibold text-fg">Test Panels</div>
          <div className="flex flex-col gap-2 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3 md:items-start">
            {testPanels.map((p) => (
              <div key={p.id} className="bg-card border border-line rounded-card shadow-raise p-3.5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="text-body font-semibold text-fg">
                    {p.name} {!p.active && <span className="text-bad-fg font-normal">(inactive)</span>}
                  </div>
                  <form action={setTestPanelActiveAction.bind(null, p.id, !p.active)}>
                    <button type="submit" className={`text-caption font-semibold cursor-pointer ${p.active ? "text-bad-fg" : "text-ok-fg"}`}>
                      {p.active ? "Deactivate" : "Reactivate"}
                    </button>
                  </form>
                </div>
                <div className="text-label text-fg-muted">{p.testNames.join(", ")}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile card grid: unfiltered, unchanged */}
      <div className="flex flex-col gap-3 md:hidden">
        {sampleTypes.map((st) => (
          <SampleTypeCard key={st.id} st={st} />
        ))}
        {sampleTypes.length === 0 && <div className="text-label text-fg-muted">No sample types yet — add one above.</div>}
      </div>

      {/* Desktop card grid: filtered by search */}
      <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3 md:items-start">
        {filtered.map((st) => (
          <SampleTypeCard key={st.id} st={st} />
        ))}
        {filtered.length === 0 && (
          <div className="md:col-span-full text-label text-fg-muted">
            {sampleTypes.length === 0 ? "No sample types yet — add one above." : "No sample types or tests match your search."}
          </div>
        )}
      </div>
    </div>
  );
}

function SampleTypeCard({ st }: { st: SampleTypeRow }) {
  return (
    <div className="bg-card border border-line rounded-card shadow-raise p-3.5">
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="text-body font-semibold text-fg">
          {st.name} {!st.active && <span className="text-bad-fg font-normal">(inactive)</span>}
        </div>
        <form action={setSampleTypeActiveAction.bind(null, st.id, !st.active)}>
          <button type="submit" className={`text-caption font-semibold cursor-pointer ${st.active ? "text-bad-fg" : "text-ok-fg"}`}>
            {st.active ? "Deactivate" : "Reactivate"}
          </button>
        </form>
      </div>
      <div className="text-caption text-fg-muted mb-2">
        TAT {st.targetTatHours}h &middot; Retention {st.retentionDays}d
      </div>
      <div className="flex flex-col gap-1.5">
        {st.tests.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-2 text-label border-t border-line-soft pt-1.5">
            <div>
              <span className={`font-medium ${t.active ? "text-fg" : "text-fg-muted line-through"}`}>{t.name}</span>
              <span className="text-fg-muted"> &middot; {t.spec}</span>
              {(t.resultType === "CATEGORICAL" || t.resultType === "TEXT") && (
                <span className="ml-1.5 inline-block text-caption font-semibold px-2 py-0.5 rounded-full bg-sunken text-fg-muted align-middle">
                  {t.resultType === "CATEGORICAL" ? "Categorical" : "Text"}
                </span>
              )}
              {t.resultMode === "MULTI" && (
                <span className="ml-1.5 inline-block text-caption font-semibold px-2 py-0.5 rounded-full bg-brand-100 text-link align-middle">
                  {[t.replicateCount ? `×${t.replicateCount}` : null, t.intervalPlan ? t.intervalPlan.split(",").length + " pts" : null]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
            </div>
            <form action={setTestCatalogActiveAction.bind(null, t.id, !t.active)}>
              <button type="submit" className={`text-caption font-semibold cursor-pointer shrink-0 ${t.active ? "text-bad-fg" : "text-ok-fg"}`}>
                {t.active ? "Deactivate" : "Reactivate"}
              </button>
            </form>
          </div>
        ))}
        {st.tests.length === 0 && <div className="text-label text-fg-muted">No tests defined yet.</div>}
      </div>
    </div>
  );
}
