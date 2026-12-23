import { Suspense } from "react";
import { BusinessUnitInsights } from "@/components/insights/lists";
import { headers } from "next/headers";
import { requirePageRole } from "@/lib/auth";
import { canManageInventoryAndCatalog } from "@/lib/roles";
import { prisma } from "@/lib/db";
import BackHeader from "@/components/BackHeader";
import BusinessUnitsListClient from "@/components/BusinessUnitsListClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Business Units" };

export default async function AdminBusinessUnitsPage() {
  await requirePageRole(canManageInventoryAndCatalog);
  const [businessUnits] = await Promise.all([
    prisma.businessUnit.findMany({ orderBy: { name: "asc" } }),
  ]);

  const h = await headers();
  const host = h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const portalUrlFor = (token: string) => (host ? `${proto}://${host}/portal/${token}` : null);

  const rows = businessUnits.map((bu) => ({
    id: bu.id,
    name: bu.name,
    active: bu.active,
    portalUrl: bu.portalToken ? portalUrlFor(bu.portalToken) : null,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title="Business Units" backHref="/profile" hideDesktop />
      <BusinessUnitsListClient
        insights={
          <Suspense fallback={null}>
            <BusinessUnitInsights />
          </Suspense>
        } units={rows} />
    </div>
  );
}
