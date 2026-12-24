import { cache } from "react";
import { prisma } from "@/lib/db";
import { relativeTime, dueLabelFor } from "@/lib/format";
import { SAMPLE_STATUS_SHORT, CUSTODY_DOT_COLOR, type SampleStatus } from "@/lib/status";

const OPEN_STATUSES = ["Pending Login", "In Testing", "Awaiting Supervisor Review", "Awaiting QA Approval"];

// cache(): the layout and a page asking in the same request share one query.
export const getUnreadCount = cache(async (userId: string) => {
  return prisma.notification.count({ where: { userId, unread: true } });
});

export type NotificationRow = {
  id: string;
  title: string;
  body: string;
  sampleId: string | null;
  unread: boolean;
  createdAt: Date;
};

// Shared by the web notifications bell/page (src/lib/actions/notifications.ts,
// which resolves userId from the cookie session) and the mobile
// GET /api/mobile/notifications route (which resolves it from the Bearer
// token) — same query, same shape, whichever auth surface called it.
export async function listNotifications(userId: string): Promise<NotificationRow[]> {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return notifications.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    sampleId: n.sampleId,
    unread: n.unread,
    createdAt: n.createdAt,
  }));
}

export async function markAllNotificationsRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, unread: true },
    data: { unread: false },
  });
}

export async function getDashboardData() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    statusCounts,
    overdueRows,
    rejectedEvents,
    queueRows,
    approvedLast7,
    rejectedLast7,
  ] = await Promise.all([
    prisma.sample.groupBy({ by: ["status"], where: { status: { in: OPEN_STATUSES } }, _count: { _all: true } }),
    // The window count gives the total overdue alongside the three oldest rows.
    prisma.$queryRaw<{ total: bigint; name: string | null; id: string; type: string; receivedDate: Date }[]>`
      SELECT s.id, s.name, s.type, s."receivedDate", COUNT(*) OVER() AS total FROM "Sample" s
      LEFT JOIN "SampleTypeCatalog" c ON s."sampleTypeId" = c.id
      WHERE s.status = ANY(${OPEN_STATUSES})
      AND s."receivedDate" + (COALESCE(c."targetTatHours", 48) || ' hours')::interval < now()
      ORDER BY s."receivedDate" ASC
      LIMIT 3
    `,
    prisma.custodyEvent.findMany({
      where: { label: { contains: "Rejected" }, sample: { status: "Rejected" } },
      orderBy: { time: "desc" },
      take: 3,
      include: { sample: { select: { id: true, name: true, type: true, source: true } } },
    }),
    prisma.sample.findMany({
      where: { status: { in: OPEN_STATUSES } },
      orderBy: { receivedDate: "asc" },
      take: 5,
      include: { sampleType: { select: { targetTatHours: true } } },
    }),
    prisma.sample.count({ where: { status: "Complete", approvedAt: { gte: sevenDaysAgo } } }),
    prisma.custodyEvent.count({ where: { label: { contains: "Rejected" }, time: { gte: sevenDaysAgo } } }),
  ]);

  const countFor = (...statuses: string[]) =>
    statusCounts.filter((c) => statuses.includes(c.status)).reduce((sum, c) => sum + c._count._all, 0);
  const pendingLogin = countFor("Pending Login");
  const inTesting = countFor("In Testing");
  const awaitingReview = countFor("Awaiting Supervisor Review", "Awaiting QA Approval");
  const overdueCount = Number(overdueRows[0]?.total ?? 0);
  const overdueSamples = overdueRows;

  type AttentionItem = {
    id: string;
    tag: "REJECTED" | "OVERDUE";
    title: string;
    body: string;
  };

  const attentionItems: AttentionItem[] = [
    ...rejectedEvents.map((e) => ({
      id: e.sample.id,
      tag: "REJECTED" as const,
      title: e.sample.name || e.sample.id,
      body: e.detail || `${e.sample.type} · ${e.sample.source}`,
    })),
    ...overdueSamples.map((s) => ({
      id: s.id,
      tag: "OVERDUE" as const,
      title: s.name || s.id,
      body: `${s.type} · Received ${relativeTime(s.receivedDate)}`,
    })),
  ].slice(0, 4);

  const queueSamples = queueRows.map((s) => {
    const due = dueLabelFor(s.receivedDate, s.sampleType?.targetTatHours ?? 48);
    return {
      id: s.id,
      name: s.name,
      type: s.type,
      source: s.source,
      status: s.status,
      dotColor: CUSTODY_DOT_COLOR[s.status as SampleStatus] ?? "var(--color-ink-400)",
      statusShort: SAMPLE_STATUS_SHORT[s.status as SampleStatus] ?? s.status,
      dueLabel: due.label,
      dueColor: due.color,
    };
  });

  const reviewedLast7 = approvedLast7 + rejectedLast7;
  const passRate = reviewedLast7 > 0 ? Math.round((approvedLast7 / reviewedLast7) * 100) : null;

  return {
    pendingLogin,
    inTesting,
    awaitingReview,
    overdueCount,
    attentionItems,
    queueSamples,
    approvedLast7,
    rejectedLast7,
    passRate,
  };
}

export async function getSampleDetail(id: string) {
  return prisma.sample.findUnique({
    where: { id },
    include: {
      tests: {
        orderBy: { order: "asc" },
        include: {
          attachments: { orderBy: { uploadedAt: "desc" } },
          correctedBy: { select: { name: true } },
          worksheet: { select: { data: true } },
        },
      },
      custodyEvents: { orderBy: { order: "asc" } },
      sampleType: true,
      businessUnit: true,
      project: { select: { id: true, name: true } },
      deviations: { orderBy: { openedAt: "desc" } },
      retestOf: { select: { id: true, type: true } },
      retests: { select: { id: true, type: true, status: true } },
      reports: { orderBy: { uploadedAt: "desc" } },
    },
  });
}

export async function getNextSampleId() {
  // Transaction with a row lock on a dedicated counter row makes ID
  // generation safe under concurrency — two simultaneous sample creations
  // can no longer read the same max and both receive the same ID.
  return prisma.$transaction(async (tx) => {
    const counter = await tx.sampleIdCounter.upsert({
      where: { id: "default" },
      update: { lastValue: { increment: 1 } },
      create: { id: "default", lastValue: 144 },
    });
    return `LAB-24-${String(counter.lastValue).padStart(4, "0")}`;
  });
}
