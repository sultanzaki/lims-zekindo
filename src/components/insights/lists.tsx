// Analysis panels for the list pages. Each is its own server component so the
// list above never waits for them (render inside <Suspense>).
import { prisma } from "@/lib/db";
import { formatDate, relativeTime } from "@/lib/format";
import { Bars, InsightRow, Items, Widget } from "@/components/insights/widgets";
import { ROLE_LABELS, type AccessRole } from "@/lib/roles";

const DAY = 24 * 60 * 60 * 1000;
const OPEN = ["Pending Login", "In Testing", "Awaiting Supervisor Review", "Awaiting QA Approval"];

const top = <T,>(rows: T[], value: (r: T) => number, n = 5) => [...rows].sort((a, b) => value(b) - value(a)).slice(0, n);

export async function SampleInsights() {
  const [byStatus, byType, open] = await Promise.all([
    prisma.sample.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.sample.groupBy({ by: ["type"], _count: { _all: true } }),
    prisma.sample.findMany({
      where: { status: { in: OPEN } },
      orderBy: { receivedDate: "asc" },
      take: 30,
      select: { id: true, name: true, type: true, receivedDate: true, sampleType: { select: { targetTatHours: true } } },
    }),
  ]);
  const now = Date.now();
  const due = open
    .map((s) => ({ ...s, dueAt: s.receivedDate.getTime() + (s.sampleType?.targetTatHours ?? 48) * 60 * 60 * 1000 }))
    .sort((a, b) => a.dueAt - b.dueAt)
    .slice(0, 5);
  return (
    <InsightRow>
      <Widget title="By status">
        <Bars rows={["Pending Login", "In Testing", "Awaiting Supervisor Review", "Awaiting QA Approval", "Complete", "Rejected"].map((status) => ({ label: status, value: byStatus.find((b) => b.status === status)?._count._all ?? 0 }))} />
      </Widget>
      <Widget title="By sample type">
        <Bars rows={top(byType, (r) => r._count._all, 6).map((r) => ({ label: r.type, value: r._count._all }))} />
      </Widget>
      <Widget title="Due first" href="/calendar" linkLabel="Calendar">
        <Items
          empty="No open samples."
          rows={due.map((s) => ({ key: s.id, title: s.name || s.type, subtitle: s.id, href: `/samples/${s.id}`, danger: s.dueAt < now, meta: s.dueAt < now ? "Overdue" : formatDate(new Date(s.dueAt)) }))}
        />
      </Widget>
    </InsightRow>
  );
}

export async function EquipmentInsights() {
  const [calibration, byStatus, events] = await Promise.all([
    prisma.equipment.findMany({ where: { nextCalibrationDue: { not: null } }, orderBy: { nextCalibrationDue: "asc" }, take: 5, select: { id: true, name: true, assetTag: true, nextCalibrationDue: true } }),
    prisma.equipment.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.equipmentEvent.findMany({ orderBy: { performedAt: "desc" }, take: 5, include: { equipment: { select: { name: true } } } }),
  ]);
  const now = Date.now();
  return (
    <InsightRow>
      <Widget title="Next calibrations">
        <Items rows={calibration.map((e) => ({ key: e.id, title: e.name, subtitle: e.assetTag, href: `/inventory/equipment/${e.id}`, meta: formatDate(e.nextCalibrationDue!), danger: e.nextCalibrationDue!.getTime() < now }))} empty="No calibration dates recorded." />
      </Widget>
      <Widget title="Condition">
        <Bars rows={byStatus.map((s) => ({ label: s.status, value: s._count._all }))} />
      </Widget>
      <Widget title="Latest activity">
        <Items rows={events.map((e) => ({ key: e.id, title: e.equipment.name, subtitle: e.detail || e.type.replaceAll("_", " ").toLowerCase(), meta: relativeTime(e.performedAt), href: `/inventory/equipment/${e.equipmentId}` }))} empty="No activity recorded yet." />
      </Widget>
    </InsightRow>
  );
}

export async function ReagentInsights() {
  const [expiring, all, moves] = await Promise.all([
    prisma.reagent.findMany({ where: { expiryDate: { not: null } }, orderBy: { expiryDate: "asc" }, take: 5, select: { id: true, name: true, lotNumber: true, expiryDate: true } }),
    prisma.reagent.groupBy({ by: ["category"], _count: { _all: true } }),
    prisma.reagentTransaction.findMany({ orderBy: { performedAt: "desc" }, take: 5, include: { reagent: { select: { name: true, unit: true } } } }),
  ]);
  const now = Date.now();
  return (
    <InsightRow>
      <Widget title="Expiring first">
        <Items rows={expiring.map((r) => ({ key: r.id, title: r.name, subtitle: `Lot ${r.lotNumber}`, href: `/inventory/reagents/${r.id}`, meta: formatDate(r.expiryDate!), danger: r.expiryDate!.getTime() < now + 30 * DAY }))} empty="No expiry dates recorded." />
      </Widget>
      <Widget title="By category">
        <Bars rows={all.map((c) => ({ label: c.category, value: c._count._all }))} />
      </Widget>
      <Widget title="Latest stock movements">
        <Items rows={moves.map((m) => ({ key: m.id, title: m.reagent.name, subtitle: m.type.toLowerCase(), meta: `${m.quantityChange > 0 ? "+" : ""}${m.quantityChange} ${m.reagent.unit}`, href: `/inventory/reagents/${m.reagentId}` }))} empty="No stock movements yet." />
      </Widget>
    </InsightRow>
  );
}

export async function UserInsights() {
  const [byRole, recent, work] = await Promise.all([
    prisma.user.groupBy({ by: ["accessRole"], where: { active: true }, _count: { _all: true } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { user: { select: { name: true } } } }),
    prisma.auditLog.groupBy({ by: ["userId"], where: { createdAt: { gte: new Date(Date.now() - 30 * DAY) }, userId: { not: null } }, _count: { _all: true } }),
  ]);
  const names = await prisma.user.findMany({ select: { id: true, name: true } });
  return (
    <InsightRow>
      <Widget title="Active accounts by role">
        <Bars rows={byRole.map((r) => ({ label: ROLE_LABELS[r.accessRole as AccessRole] ?? r.accessRole, value: r._count._all }))} />
      </Widget>
      <Widget title="Actions in the last 30 days">
        <Bars rows={top(work, (w) => w._count._all).map((w) => ({ label: names.find((n) => n.id === w.userId)?.name ?? "Unknown", value: w._count._all }))} />
      </Widget>
      <Widget title="Latest activity" href="/admin/audit" linkLabel="Audit log">
        <Items rows={recent.map((a) => ({ key: a.id, title: a.action.replaceAll(".", " · ").replaceAll("_", " "), subtitle: a.user?.name ?? "System", meta: relativeTime(a.createdAt) }))} />
      </Widget>
    </InsightRow>
  );
}

export async function BusinessUnitInsights() {
  const [units, open, requests] = await Promise.all([
    prisma.businessUnit.findMany({ select: { id: true, name: true, _count: { select: { samples: true } } } }),
    prisma.sample.groupBy({ by: ["businessUnitId"], where: { status: { in: OPEN }, businessUnitId: { not: null } }, _count: { _all: true } }),
    prisma.testRequest.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  return (
    <InsightRow>
      <Widget title="Samples per unit">
        <Bars rows={top(units, (u) => u._count.samples, 6).map((u) => ({ label: u.name, value: u._count.samples }))} empty="No samples are linked to a unit yet." />
      </Widget>
      <Widget title="Open samples per unit">
        <Bars rows={units.map((u) => ({ label: u.name, value: open.find((o) => o.businessUnitId === u.id)?._count._all ?? 0 })).filter((r) => r.value)} empty="No open samples." />
      </Widget>
      <Widget title="Latest test requests" href="/requests">
        <Items rows={requests.map((r) => ({ key: r.id, title: r.sampleName, subtitle: r.businessUnit ?? r.name, meta: relativeTime(r.createdAt), href: "/requests" }))} empty="No requests yet." />
      </Widget>
    </InsightRow>
  );
}

export async function RequestInsights() {
  const all = await prisma.testRequest.findMany({ orderBy: { createdAt: "desc" }, take: 200, select: { businessUnit: true, priority: true, status: true, createdAt: true, handledAt: true } });
  const count = (key: (r: (typeof all)[number]) => string) => {
    const map = new Map<string, number>();
    for (const r of all) map.set(key(r), (map.get(key(r)) ?? 0) + 1);
    return top([...map], ([, v]) => v, 6).map(([label, value]) => ({ label, value }));
  };
  const handled = all.filter((r) => r.handledAt);
  const hours = handled.length ? Math.round(handled.reduce((sum, r) => sum + (r.handledAt!.getTime() - r.createdAt.getTime()), 0) / handled.length / 3_600_000) : null;
  return (
    <InsightRow>
      <Widget title="Requests by company or unit">
        <Bars rows={count((r) => r.businessUnit || "Not stated")} empty="No requests yet." />
      </Widget>
      <Widget title="By priority">
        <Bars rows={count((r) => r.priority)} empty="No requests yet." />
      </Widget>
      <Widget title="Response">
        <div className="my-auto text-center py-3">
          <div className="font-mono-data text-[32px] font-semibold text-text">{hours === null ? "—" : hours < 1 ? "<1 h" : `${hours} h`}</div>
          <div className="text-xs text-muted">average time to a decision, from {handled.length} handled</div>
        </div>
      </Widget>
    </InsightRow>
  );
}

export async function ProjectInsights() {
  const [samples, targets, recent] = await Promise.all([
    prisma.sample.groupBy({ by: ["status"], where: { projectId: { not: null } }, _count: { _all: true } }),
    prisma.project.findMany({ where: { status: "Active", targetDate: { not: null } }, orderBy: { targetDate: "asc" }, take: 5, include: { owner: { select: { name: true } } } }),
    prisma.sample.findMany({ where: { projectId: { not: null } }, orderBy: { createdAt: "desc" }, take: 5, include: { project: { select: { name: true } } } }),
  ]);
  return (
    <InsightRow>
      <Widget title="Project samples by status">
        <Bars rows={samples.map((s) => ({ label: s.status, value: s._count._all }))} empty="No samples in projects yet." />
      </Widget>
      <Widget title="Upcoming targets">
        <Items rows={targets.map((p) => ({ key: p.id, title: p.name, subtitle: p.owner.name, href: `/projects/${p.id}`, meta: formatDate(p.targetDate!), danger: p.targetDate!.getTime() < Date.now() }))} empty="No target dates set." />
      </Widget>
      <Widget title="Latest project samples">
        <Items rows={recent.map((s) => ({ key: s.id, title: s.name || s.type, subtitle: s.project?.name, meta: s.status, href: `/samples/${s.id}` }))} />
      </Widget>
    </InsightRow>
  );
}

export async function AuditInsights() {
  const since = new Date(Date.now() - 30 * DAY);
  const [byEntity, byAction, byUser, names] = await Promise.all([
    prisma.auditLog.groupBy({ by: ["entityType"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    prisma.auditLog.groupBy({ by: ["action"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    prisma.auditLog.groupBy({ by: ["userId"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    prisma.user.findMany({ select: { id: true, name: true } }),
  ]);
  return (
    <InsightRow>
      <Widget title="By record type, last 30 days">
        <Bars rows={top(byEntity, (r) => r._count._all).map((r) => ({ label: r.entityType, value: r._count._all }))} />
      </Widget>
      <Widget title="Most frequent actions">
        <Bars rows={top(byAction, (r) => r._count._all).map((r) => ({ label: r.action.replaceAll(".", " · ").replaceAll("_", " "), value: r._count._all }))} />
      </Widget>
      <Widget title="By person">
        <Bars rows={top(byUser, (r) => r._count._all).map((r) => ({ label: names.find((n) => n.id === r.userId)?.name ?? "System", value: r._count._all }))} />
      </Widget>
    </InsightRow>
  );
}

export async function StorageInsights() {
  const places = await prisma.storageLocation.findMany({ select: { id: true, name: true, _count: { select: { reagents: true, equipment: true } } } });
  return (
    <InsightRow>
      <Widget title="Reagents per location">
        <Bars rows={top(places, (p) => p._count.reagents).map((p) => ({ label: p.name, value: p._count.reagents, href: `/inventory/warehouse/${p.id}` }))} empty="No reagents are placed yet." />
      </Widget>
      <Widget title="Equipment per location">
        <Bars rows={top(places, (p) => p._count.equipment).map((p) => ({ label: p.name, value: p._count.equipment, href: `/inventory/warehouse/${p.id}` }))} empty="No equipment is placed yet." />
      </Widget>
      <Widget title="Empty locations">
        <Items rows={places.filter((p) => !p._count.reagents && !p._count.equipment).slice(0, 5).map((p) => ({ key: p.id, title: p.name, href: `/inventory/warehouse/${p.id}` }))} empty="Every location holds something." />
      </Widget>
    </InsightRow>
  );
}

export async function CatalogInsights() {
  const [types, tests] = await Promise.all([
    prisma.sampleTypeCatalog.findMany({ select: { name: true, targetTatHours: true, _count: { select: { samples: true } } } }),
    prisma.testCatalog.groupBy({ by: ["judgement"], where: { active: true }, _count: { _all: true } }),
  ]);
  return (
    <InsightRow>
      <Widget title="Most requested sample types">
        <Bars rows={top(types, (t) => t._count.samples).map((t) => ({ label: t.name, value: t._count.samples }))} empty="No samples logged yet." />
      </Widget>
      <Widget title="Longest target turnaround (hours)">
        <Bars rows={top(types, (t) => t.targetTatHours).map((t) => ({ label: t.name, value: t.targetTatHours }))} />
      </Widget>
      <Widget title="How verdicts are decided">
        <Bars rows={tests.map((t) => ({ label: t.judgement === "MANUAL" ? "By the Supervisor" : "Automatically from the specification", value: t._count._all }))} />
      </Widget>
    </InsightRow>
  );
}

/** What is waiting for this person, shown beside their alerts. */
export async function WaitingForYou({ role }: { role: string }) {
  const [samples, requests] = await Promise.all([
    prisma.sample.findMany({
      where: { status: { in: role === "SUPERVISOR" ? ["Awaiting Supervisor Review"] : role === "QA_MANAGER" ? ["Awaiting QA Approval"] : role === "ADMIN" ? ["Awaiting Supervisor Review", "Awaiting QA Approval"] : ["Pending Login", "In Testing"] } },
      orderBy: { receivedDate: "asc" },
      take: 6,
      select: { id: true, name: true, type: true, status: true },
    }),
    role === "TECHNICIAN" ? [] : prisma.testRequest.findMany({ where: { status: "New" }, orderBy: { createdAt: "asc" }, take: 5 }),
  ]);
  return (
    <>
      <Widget title={role === "TECHNICIAN" ? "Samples to test" : "Waiting for your signature"} href="/samples">
        <Items rows={samples.map((s) => ({ key: s.id, title: s.name || s.type, subtitle: s.id, meta: s.status, href: `/samples/${s.id}` }))} empty="Nothing is waiting." />
      </Widget>
      {role !== "TECHNICIAN" && (
        <Widget title="New test requests" href="/requests">
          <Items rows={requests.map((r) => ({ key: r.id, title: r.sampleName, subtitle: r.name, meta: relativeTime(r.createdAt), href: "/requests" }))} empty="No new requests." />
        </Widget>
      )}
    </>
  );
}

export async function DeviationInsights() {
  const all = await prisma.deviation.findMany({ orderBy: { openedAt: "asc" }, take: 300, include: { sample: { select: { id: true, type: true } } } });
  const count = (key: (d: (typeof all)[number]) => string) => {
    const map = new Map<string, number>();
    for (const d of all) map.set(key(d), (map.get(key(d)) ?? 0) + 1);
    return top([...map], ([, v]) => v).map(([label, value]) => ({ label, value }));
  };
  return (
    <InsightRow>
      <Widget title="By severity">
        <Bars rows={count((d) => d.severity ?? "Not graded")} empty="No deviations yet." />
      </Widget>
      <Widget title="By sample type">
        <Bars rows={count((d) => d.sample.type)} empty="No deviations yet." />
      </Widget>
      <Widget title="Oldest still open">
        <Items rows={all.filter((d) => d.status !== "Closed").slice(0, 5).map((d) => ({ key: d.id, title: d.sample.id, subtitle: d.sample.type, meta: relativeTime(d.openedAt), href: `/samples/${d.sample.id}` }))} empty="Nothing is open." />
      </Widget>
    </InsightRow>
  );
}

export async function ProfileInsights({ userId }: { userId: string }) {
  const [activity, tests, deviations] = await Promise.all([
    prisma.auditLog.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.test.findMany({ where: { submittedById: userId }, take: 6, orderBy: { sample: { receivedDate: "desc" } }, include: { sample: { select: { id: true, status: true } } } }),
    prisma.deviation.findMany({ where: { assigneeId: userId, status: { not: "Closed" } }, take: 6, include: { sample: { select: { id: true, type: true } } } }),
  ]);
  return (
    <InsightRow>
      <Widget title="Your recent activity">
        <Items rows={activity.map((a) => ({ key: a.id, title: a.action.replaceAll(".", " · ").replaceAll("_", " "), meta: relativeTime(a.createdAt) }))} empty="Nothing recorded yet." />
      </Widget>
      <Widget title="Results you submitted">
        <Items rows={tests.map((t) => ({ key: t.id, title: t.name, subtitle: t.sample.id, meta: t.sample.status, href: `/samples/${t.sample.id}` }))} empty="No results submitted yet." />
      </Widget>
      <Widget title="Deviations assigned to you">
        <Items rows={deviations.map((d) => ({ key: d.id, title: d.sample.id, subtitle: d.sample.type, meta: d.dueDate ? formatDate(d.dueDate) : d.status, href: "/deviations" }))} empty="None assigned." />
      </Widget>
    </InsightRow>
  );
}

/** Beside the new-sample form. */
export async function IntakeAside() {
  const [recent, types] = await Promise.all([
    prisma.sample.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, name: true, type: true, status: true } }),
    prisma.sampleTypeCatalog.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { name: true, targetTatHours: true } }),
  ]);
  return (
    <>
      <Widget title="Logged most recently" href="/samples">
        <Items rows={recent.map((s) => ({ key: s.id, title: s.name || s.type, subtitle: s.id, meta: s.status, href: `/samples/${s.id}` }))} empty="No samples yet." />
      </Widget>
      <Widget title="Target turnaround">
        <Items rows={types.map((t) => ({ key: t.name, title: t.name, meta: `${t.targetTatHours} h` }))} />
      </Widget>
    </>
  );
}
