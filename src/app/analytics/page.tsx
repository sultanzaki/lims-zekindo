import Link from "next/link";
import { requirePageRole } from "@/lib/auth";
import { canViewAnalytics } from "@/lib/roles";
import {
  getKpiSummary,
  getVolumeTrend,
  getStatusDistribution,
  getPassRejectTrend,
  getVolumeBySampleType,
  getVolumeByBusinessUnit,
  getTatComplianceByType,
  getDeviationTrend,
  getEquipmentHealth,
  getReagentHealth,
} from "@/lib/analytics";
import type { Metadata } from "next";
import BackHeader from "@/components/BackHeader";
import KpiTiles from "@/components/analytics/KpiTiles";
import AnalyticsExportBar from "@/components/AnalyticsExportBar";
import {
  SampleVolumeTrend,
  VolumeByCategoryBar,
  StatusDistributionBar,
  PassRejectTrend,
  TatComplianceByType,
  DeviationTrend,
  EquipmentHealthMeter,
  ReagentHealthMeter,
} from "@/components/analytics/Charts";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  await requirePageRole(canViewAnalytics);

  const [
    kpi,
    volumeTrend,
    statusDistribution,
    passRejectTrend,
    volumeByType,
    volumeByBu,
    tatByType,
    deviationTrend,
    equipmentHealth,
    reagentHealth,
  ] = await Promise.all([
    getKpiSummary(),
    getVolumeTrend(30),
    getStatusDistribution(),
    getPassRejectTrend(12),
    getVolumeBySampleType(6),
    getVolumeByBusinessUnit(6),
    getTatComplianceByType(),
    getDeviationTrend(12),
    getEquipmentHealth(),
    getReagentHealth(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-page md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title="Analytics" backHref="/profile" hideDesktop />
      <div className="flex-1 w-full max-w-[1680px] mx-auto px-5 md:px-9 pt-4.5 md:pt-7 pb-7 flex flex-col gap-3.5 md:gap-4">
        <div className="hidden md:block">
          <h1 className="text-title font-bold text-fg tracking-tight">Analytics</h1>
          <div className="text-body text-fg-muted mt-0.5">Volume, turnaround and quality at a glance</div>
        </div>
        <AnalyticsExportBar
          kpi={kpi}
          volumeTrend={volumeTrend}
          statusDistribution={statusDistribution}
          passRejectTrend={passRejectTrend}
          volumeByType={volumeByType}
          volumeByBu={volumeByBu}
          tatByType={tatByType}
          deviationTrend={deviationTrend}
          equipmentHealth={equipmentHealth}
          reagentHealth={reagentHealth}
        />
        <Link
          href="/analytics/insights"
          className="no-print flex items-center justify-between gap-2 bg-card border border-line rounded-card shadow-raise px-4 py-3"
        >
          <div>
            <div className="text-body font-semibold text-fg">Advanced Insights</div>
            <div className="text-caption text-fg-muted mt-0.5">TAT prediction, result anomalies, technician performance</div>
          </div>
          <svg width="8" height="14" viewBox="0 0 8 14" className="shrink-0">
            <path d="M1 1l6 6-6 6" stroke="var(--color-line-strong)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>

        <KpiTiles kpi={kpi} />
        <div className="flex flex-col gap-3.5 md:grid md:grid-cols-2 md:gap-4 md:items-start">
          <SampleVolumeTrend data={volumeTrend} />
          <PassRejectTrend data={passRejectTrend} />
          <TatComplianceByType data={tatByType} />
          <StatusDistributionBar data={statusDistribution} />
          <VolumeByCategoryBar title="Volume by sample type" subtitle="Received samples, all time" data={volumeByType} />
          <VolumeByCategoryBar title="Volume by business unit" subtitle="Received samples, all time" data={volumeByBu} />
          <DeviationTrend data={deviationTrend} />
          <EquipmentHealthMeter
            operational={equipmentHealth.operational}
            underMaintenance={equipmentHealth.underMaintenance}
            outOfService={equipmentHealth.outOfService}
          />
          <ReagentHealthMeter
            ok={reagentHealth.ok}
            expiringSoon={reagentHealth.expiringSoon}
            lowStock={reagentHealth.lowStock}
            expired={reagentHealth.expired}
          />
        </div>
      </div>
    </div>
  );
}
