import { Suspense } from "react";
import { AuditInsights } from "@/components/insights/lists";
import { requirePageRole } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { prisma } from "@/lib/db";
import BackHeader from "@/components/BackHeader";
import AuditLogClient from "@/components/AuditLogClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Audit Log" };

export default async function AdminAuditPage() {
  await requirePageRole(isAdmin);
  const entries = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    include: { user: { select: { name: true } } },
  });

  const userEntityIds = [...new Set(entries.filter((e) => e.entityType === "User").map((e) => e.entityId))];
  const referencedUsers = userEntityIds.length
    ? await prisma.user.findMany({ where: { id: { in: userEntityIds } }, select: { id: true, name: true } })
    : [];
  const userNameById = new Map(referencedUsers.map((u) => [u.id, u.name]));

  const rows = entries.map((e) => ({
    id: e.id,
    action: e.action,
    entityType: e.entityType,
    entityId: e.entityId,
    entityLabel: e.entityType === "User" ? userNameById.get(e.entityId) ?? null : null,
    detail: e.detail,
    metadata: e.metadata as Record<string, { from: unknown; to: unknown }> | null,
    createdAt: e.createdAt,
    actorName: e.user?.name ?? "System",
  }));

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title="Audit Log" backHref="/profile" hideDesktop />
      <AuditLogClient entries={rows} insights={<Suspense fallback={null}><AuditInsights /></Suspense>} />
    </div>
  );
}
