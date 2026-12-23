import { Suspense } from "react";
import { WaitingForYou } from "@/components/insights/lists";
import { requirePageUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import BottomNav from "@/components/BottomNav";
import ScanModeSwitch from "@/components/ScanModeSwitch";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Scan" };

export default async function ScanPage() {
  const user = await requirePageUser();
  const unread = await getUnreadCount(user.id);

  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <div className="px-5 pt-6 md:pt-10 pb-4 bg-white border-b border-border">
        <div className="text-[19px] font-bold text-text tracking-tight">Scan Barcode</div>
        <div className="text-xs text-muted mt-0.5">Samples, equipment, reagents, and warehouse locations</div>
      </div>
      <div className="flex-1 flex flex-col md:w-full md:max-w-[1680px] md:mx-auto md:grid md:grid-cols-[minmax(0,1fr)_360px] md:items-start md:gap-5 md:px-7 md:py-4">
        <div className="flex-1 flex flex-col md:h-[640px] md:min-w-0">
          <ScanModeSwitch />
        </div>
        <div className="hidden md:flex md:flex-col md:gap-4 md:pt-3.5">
          <Suspense fallback={null}>
            <WaitingForYou role={user.accessRole} />
          </Suspense>
        </div>
      </div>
      <BottomNav active="scan" unreadCount={unread} />
    </div>
  );
}
