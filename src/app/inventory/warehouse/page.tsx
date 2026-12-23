import { Suspense } from "react";
import { StorageInsights } from "@/components/insights/lists";
import { requirePageRole } from "@/lib/auth";
import { canManageInventoryAndCatalog } from "@/lib/roles";
import { prisma } from "@/lib/db";
import { buildLocationTree, flattenForSelect } from "@/lib/warehouse";
import BackHeader from "@/components/BackHeader";
import WarehouseToolbar from "@/components/WarehouseToolbar";
import WarehouseTree from "@/components/WarehouseTree";
import WarehouseViewSwitch from "@/components/WarehouseViewSwitch";
import type { WarehouseGraphNode } from "@/components/WarehouseHierarchyGraph";
import EmptyState from "@/components/ui/EmptyState";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Storage Locations" };

export default async function WarehousePage() {
  await requirePageRole(canManageInventoryAndCatalog);
  const [all] = await Promise.all([
    prisma.storageLocation.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { reagents: true, equipment: true } } },
    }),
  ]);
  const nodes = all.map((l) => ({
    id: l.id,
    name: l.name,
    parentId: l.parentId,
    active: l.active,
    notes: l.notes,
    directReagents: l._count.reagents,
    directEquipment: l._count.equipment,
  }));
  const tree = buildLocationTree(nodes);
  const parentOptions = flattenForSelect(nodes);
  const activeLocations = nodes.filter((n) => n.active).length;
  const totalItems = nodes.reduce((sum, n) => sum + n.directReagents + n.directEquipment, 0);

  const graphNodes: WarehouseGraphNode[] = nodes.map((n) => ({
    id: n.id,
    name: n.name,
    parentId: n.parentId,
    active: n.active,
    itemCount: tree.totalItems(n.id),
  }));

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title="Storage Locations" backHref="/profile" hideDesktop />
      <div className="flex-1 px-5 md:px-9 pt-4.5 md:pt-7 pb-7 md:pb-9 flex flex-col gap-3.5 md:gap-5 md:max-w-[1680px] md:w-full md:mx-auto">
        <WarehouseToolbar
          totalLocations={nodes.length}
          activeLocations={activeLocations}
          totalItems={totalItems}
          parentOptions={parentOptions}
        />

        <Suspense fallback={null}>
          <StorageInsights />
        </Suspense>

        {nodes.length > 0 ? (
          <WarehouseViewSwitch nodes={graphNodes}>
            <WarehouseTree tree={tree} />
          </WarehouseViewSwitch>
        ) : (
          <EmptyState>No warehouse locations yet — add one above.</EmptyState>
        )}
      </div>
    </div>
  );
}
