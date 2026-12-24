import { notFound } from "next/navigation";
import { requirePageRole } from "@/lib/auth";
import { canManageInventoryAndCatalog } from "@/lib/roles";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import { signedUrlFor } from "@/lib/storage";
import { pathForLocationId } from "@/lib/warehouse";
import BackHeader from "@/components/BackHeader";
import LinkButton from "@/components/ui/LinkButton";
import SectionLabel from "@/components/ui/SectionLabel";
import EmptyState from "@/components/ui/EmptyState";
import { ChangeStatusForm, LogCalibrationForm, LogMaintenanceForm } from "@/components/EquipmentDetailForms";
import NfcTagPanel from "@/components/NfcTagPanel";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const equipment = await prisma.equipment.findUnique({ where: { id }, select: { name: true } });
  return { title: equipment?.name ?? "Equipment" };
}

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  Operational: { bg: "var(--color-ok-bg)", color: "var(--color-ok-fg)" },
  "Under Maintenance": { bg: "var(--color-warn-bg)", color: "var(--color-warn-fg)" },
  "Out of Service": { bg: "var(--color-bad-bg)", color: "var(--color-bad-fg)" },
};

const EVENT_STYLE: Record<string, { label: string; bg: string; color: string }> = {
  CALIBRATION: { label: "Calibration", bg: "var(--color-brand-100)", color: "var(--color-brand-700)" },
  MAINTENANCE: { label: "Maintenance", bg: "var(--color-warn-bg)", color: "var(--color-warn-fg)" },
  STATUS_CHANGE: { label: "Status change", bg: "var(--color-sunken)", color: "var(--color-fg-secondary)" },
};

export default async function EquipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePageRole(canManageInventoryAndCatalog);
  const { id } = await params;

  const [equipment, activeNfcTag] = await Promise.all([
    prisma.equipment.findUnique({
      where: { id },
      include: { storageLocation: true, events: { orderBy: { performedAt: "desc" } } },
    }),
    prisma.nfcTag.findFirst({
      where: { entityType: "EQUIPMENT", entityId: id, active: true },
      select: { registeredBy: true, registeredAt: true },
    }),
  ]);
  if (!equipment) notFound();

  const events = await Promise.all(
    equipment.events.map(async (e) => ({
      ...e,
      attachmentUrl: e.attachmentStoragePath && e.attachmentFileType
        ? await signedUrlFor(e.attachmentFileType, e.attachmentStoragePath)
        : null,
    }))
  );

  const style = STATUS_STYLE[equipment.status] ?? STATUS_STYLE.Operational;
  const overdue = equipment.nextCalibrationDue && equipment.nextCalibrationDue.getTime() < new Date().getTime();
  const locationName = equipment.storageLocation
    ? await pathForLocationId(equipment.storageLocation.id)
    : equipment.location;

  return (
    <div className="min-h-screen flex flex-col bg-page md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title={equipment.name} backHref="/inventory/equipment" />
      <div className="flex-1 px-5 md:px-8 pt-4.5 pb-28 md:pb-10 flex flex-col gap-4 md:max-w-[720px] md:w-full">
        <div className="bg-card border border-line rounded-card shadow-raise overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-line-soft">
            <span className="text-label font-semibold text-fg-muted font-mono-data">{equipment.assetTag}</span>
            <span className="text-caption font-semibold px-2.5 py-1 rounded-full" style={{ background: style.bg, color: style.color }}>
              {equipment.status}
            </span>
          </div>
          <InfoRow label="Location" value={locationName || "Not set"} />
          <InfoRow label="Last calibrated" value={equipment.lastCalibratedAt ? formatDate(equipment.lastCalibratedAt) : "Never"} />
          <InfoRow
            label="Next calibration due"
            value={equipment.nextCalibrationDue ? `${formatDate(equipment.nextCalibrationDue)}${overdue ? " (overdue)" : ""}` : "Not set"}
            valueColor={overdue ? "var(--color-bad-solid)" : undefined}
            last
          />
        </div>

        <LinkButton href={`/inventory/equipment/${equipment.id}/label`} variant="secondary" size="sm">
          Print Barcode Label
        </LinkButton>

        <NfcTagPanel entityType="EQUIPMENT" entityId={equipment.id} activeTag={activeNfcTag} />

        <ChangeStatusForm id={equipment.id} currentStatus={equipment.status} />
        <LogCalibrationForm id={equipment.id} />
        <LogMaintenanceForm id={equipment.id} />

        <div>
          <SectionLabel className="mb-2.5">History ({events.length})</SectionLabel>
          <div className="flex flex-col gap-2">
            {events.map((e) => {
              const es = EVENT_STYLE[e.type] ?? { label: e.type, bg: "var(--color-sunken)", color: "var(--color-fg-secondary)" };
              return (
                <div key={e.id} className="bg-card border border-line rounded-card shadow-raise p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-caption font-semibold px-2 py-0.5 rounded-full" style={{ background: es.bg, color: es.color }}>
                      {es.label}
                    </span>
                    <span className="text-caption text-fg-muted">{formatDateTime(e.performedAt)}</span>
                  </div>
                  {e.detail && <div className="text-label text-fg mt-1.5">{e.detail}</div>}
                  <div className="text-caption text-fg-muted mt-1">
                    {e.performedBy}
                    {e.nextDueAt && ` · next due ${formatDate(e.nextDueAt)}`}
                  </div>
                  {e.attachmentUrl && e.attachmentFileName && (
                    <a href={e.attachmentUrl} target="_blank" rel="noopener noreferrer" className="text-caption font-semibold text-link mt-1.5 inline-block">
                      📎 {e.attachmentFileName}
                    </a>
                  )}
                </div>
              );
            })}
            {events.length === 0 && <EmptyState>No calibration or maintenance history yet.</EmptyState>}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, valueColor, last }: { label: string; value: string; valueColor?: string; last?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3.5 px-4 py-3 ${last ? "" : "border-b border-line-soft"}`}>
      <span className="text-body text-fg-muted shrink-0">{label}</span>
      <span className="text-body font-semibold text-right leading-snug" style={{ color: valueColor ?? "var(--color-fg)" }}>
        {value}
      </span>
    </div>
  );
}
