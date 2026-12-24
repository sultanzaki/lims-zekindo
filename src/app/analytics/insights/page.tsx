import Page from "@/components/ui/Page";
import Link from "next/link";
import { requirePageRole } from "@/lib/auth";
import { canViewAnalytics } from "@/lib/roles";
import { getTatPredictions, getResultAnomalies, getTechnicianPerformance } from "@/lib/bi";
import { formatDateTime } from "@/lib/format";
import SectionLabel from "@/components/ui/SectionLabel";
import EmptyState from "@/components/ui/EmptyState";
import type { Metadata } from "next";

function Note({ children }: { children: React.ReactNode }) {
  return <p className="text-caption text-fg-muted leading-relaxed -mt-1.5">{children}</p>;
}

export const metadata: Metadata = { title: "Advanced Insights" };

export default async function InsightsPage() {
  await requirePageRole(canViewAnalytics);

  const [predictions, anomalies, technicians] = await Promise.all([
    getTatPredictions(),
    getResultAnomalies(),
    getTechnicianPerformance(),
  ]);

  return (
    <Page title="Advanced Insights" subtitle="Turnaround estimates, unusual results and technician performance" backHref="/analytics">
      <div className="grid gap-5 xl:grid-cols-3 xl:items-start">
        <section>
          <SectionLabel className="mb-1.5">TAT Prediction by Sample Type</SectionLabel>
          <Note>
            Estimated from each type&apos;s historical average turnaround (last 20 completed samples), scaled up when the
            lab&apos;s current open queue is heavier than usual. A statistical estimate, not a guarantee.
          </Note>
          <div className="mt-2.5 flex flex-col gap-2">
            {predictions.map((p) => (
              <div key={p.sampleType} className="bg-card border border-line rounded-card shadow-raise px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body font-semibold text-fg">{p.sampleType}</span>
                  <span className="text-body font-bold text-link font-mono-data">~{p.predictedHours}h</span>
                </div>
                <div className="text-caption text-fg-muted mt-1">
                  Target {p.targetHours}h
                  {p.historicalAvgHours !== null && ` · Historical avg ${p.historicalAvgHours}h (n=${p.historicalSampleSize})`}
                  {p.historicalAvgHours === null && " · No completed history yet, using target"}
                  {" · "}
                  {p.currentOpenCount} open now
                  {p.loadFactor > 1 && ` · queue load ×${p.loadFactor}`}
                </div>
              </div>
            ))}
            {predictions.length === 0 && <EmptyState>No active sample types configured.</EmptyState>}
          </div>
        </section>

        <section>
          <SectionLabel className="mb-1.5">Result Anomalies (last 30 days)</SectionLabel>
          <Note>
            Flags a submitted result more than 2.5 standard deviations from that test&apos;s own historical mean — a
            statistical outlier check, worth a second look, not an automatic fail.
          </Note>
          <div className="mt-2.5 flex flex-col gap-2">
            {anomalies.map((a) => (
              <Link
                key={a.testId}
                href={`/samples/${a.sampleId}`}
                className="bg-card border border-warn-accent/40 rounded-card shadow-raise px-3.5 py-3 block"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body font-semibold text-fg">{a.testName}</span>
                  <span className="text-caption font-bold px-2 py-0.5 rounded-full bg-warn-bg text-warn-fg whitespace-nowrap">
                    z = {a.zScore}
                  </span>
                </div>
                <div className="text-caption text-fg-muted mt-1">
                  Result {a.result} {a.unit} · historical mean {a.mean} ± {a.stddev} {a.unit}
                </div>
                <div className="text-caption text-fg-muted mt-0.5">
                  {a.sampleId} · {formatDateTime(a.submittedAt)}
                </div>
              </Link>
            ))}
            {anomalies.length === 0 && <EmptyState>No statistical outliers in the last 30 days.</EmptyState>}
          </div>
        </section>

        <section>
          <SectionLabel className="mb-1.5">Technician Performance (last 90 days)</SectionLabel>
          <Note>
            On-time rate compares each result&apos;s submission time to the sample&apos;s TAT deadline. Out-of-spec rate
            covers only tests with a comparable numeric/exact spec.
          </Note>
          <div className="mt-2.5 flex flex-col gap-2">
            {technicians.map((t) => (
              <div key={t.userId} className="bg-card border border-line rounded-card shadow-raise px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body font-semibold text-fg">{t.name}</span>
                  <span className="text-caption text-fg-muted">{t.testsSubmitted} test{t.testsSubmitted === 1 ? "" : "s"}</span>
                </div>
                <div className="flex items-center gap-4 mt-1.5">
                  <div className="text-caption">
                    <span className="text-fg-muted">On-time </span>
                    <span
                      className="font-bold"
                      style={{ color: t.onTimeRate === null ? "var(--color-fg-secondary)" : t.onTimeRate >= 90 ? "var(--color-ok-fg)" : t.onTimeRate >= 75 ? "var(--color-warn-fg)" : "var(--color-bad-fg)" }}
                    >
                      {t.onTimeRate === null ? "—" : `${t.onTimeRate}%`}
                    </span>
                  </div>
                  <div className="text-caption">
                    <span className="text-fg-muted">Out-of-spec </span>
                    <span
                      className="font-bold"
                      style={{ color: t.outOfSpecRate === null ? "var(--color-fg-secondary)" : t.outOfSpecRate <= 5 ? "var(--color-ok-fg)" : t.outOfSpecRate <= 15 ? "var(--color-warn-fg)" : "var(--color-bad-fg)" }}
                    >
                      {t.outOfSpecRate === null ? "—" : `${t.outOfSpecRate}%`}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {technicians.length === 0 && <EmptyState>No results submitted in the last 90 days.</EmptyState>}
          </div>
        </section>
      </div>
    </Page>
  );
}
