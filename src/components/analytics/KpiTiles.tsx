import type { getKpiSummary } from "@/lib/analytics";

function severityColor(value: number | null, goodAt: number, warnAt: number): string {
  if (value === null) return "var(--color-fg)";
  if (value >= goodAt) return "var(--color-ok-fg)";
  if (value >= warnAt) return "var(--color-warn-fg)";
  return "var(--color-bad-fg)";
}

function Tile({
  label,
  value,
  valueColor,
  sub,
}: {
  label: string;
  value: string;
  valueColor?: string;
  sub?: string;
}) {
  return (
    <div className="bg-card border border-line rounded-card shadow-raise px-4 py-3.5 flex flex-col gap-1">
      <span className="text-caption font-semibold text-fg-muted">{label}</span>
      <span className="text-display font-bold tracking-tight leading-none" style={{ color: valueColor ?? "var(--color-fg)" }}>
        {value}
      </span>
      {sub && <span className="text-caption text-fg-muted mt-0.5">{sub}</span>}
    </div>
  );
}

export default function KpiTiles({ kpi }: { kpi: Awaited<ReturnType<typeof getKpiSummary>> }) {
  const deltaLabel =
    kpi.volumeDeltaPct === null ? "vs last month: n/a" : `${kpi.volumeDeltaPct >= 0 ? "+" : ""}${kpi.volumeDeltaPct}% vs last month`;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
      <Tile label="Samples this month" value={String(kpi.samplesThisMonth)} sub={deltaLabel} />
      <Tile
        label="TAT compliance (30d)"
        value={kpi.tatComplianceRate === null ? "—" : `${kpi.tatComplianceRate}%`}
        valueColor={severityColor(kpi.tatComplianceRate, 90, 75)}
      />
      <Tile
        label="Pass rate (30d)"
        value={kpi.passRate === null ? "—" : `${kpi.passRate}%`}
        valueColor={severityColor(kpi.passRate, 90, 75)}
      />
      <Tile
        label="Open & overdue"
        value={String(kpi.overdueOpenCount)}
        valueColor={kpi.overdueOpenCount > 0 ? "var(--color-bad-fg)" : "var(--color-ok-fg)"}
      />
      <Tile
        label="Equipment overdue"
        value={String(kpi.equipmentOverdue)}
        valueColor={kpi.equipmentOverdue > 0 ? "var(--color-bad-fg)" : "var(--color-ok-fg)"}
      />
      <Tile
        label="Reagent alerts"
        value={String(kpi.reagentAlertCount)}
        valueColor={kpi.reagentAlertCount > 0 ? "var(--color-warn-fg)" : "var(--color-ok-fg)"}
      />
    </div>
  );
}
