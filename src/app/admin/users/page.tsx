import { Suspense } from "react";
import { UserInsights } from "@/components/insights/lists";
import { requirePageRole } from "@/lib/auth";
import { isAdmin, ROLE_LABELS, AccessRole } from "@/lib/roles";
import { prisma } from "@/lib/db";
import BackHeader from "@/components/BackHeader";
import UsersListClient from "@/components/UsersListClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage() {
  await requirePageRole(isAdmin);
  const [users] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  const rows = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    roleLabel: ROLE_LABELS[u.accessRole as AccessRole] ?? u.accessRole,
    isAdmin: u.accessRole === "ADMIN",
    active: u.active,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title="Users" backHref="/profile" hideDesktop />
      <UsersListClient
        insights={
          <Suspense fallback={null}>
            <UserInsights />
          </Suspense>
        } users={rows} />
    </div>
  );
}
