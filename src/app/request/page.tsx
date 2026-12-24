import Image from "next/image";
import { connection } from "next/server";
import { NewRequestForm } from "@/components/RequestForms";
import { formRenderedAt } from "@/lib/test-requests";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Request Testing" };

export default async function RequestPage() {
  await connection();
  return (
    <main className="min-h-screen bg-page px-4 py-8">
      <div className="max-w-[560px] mx-auto flex flex-col gap-4">
        <Image src="/zekindo-logo.png" alt="Zekindo Chemicals" width={120} height={40} className="h-auto w-[120px]" />
        <div>
          <h1 className="text-title font-bold text-fg">Request Testing</h1>
          <p className="text-body text-fg-muted mt-1">
            Tell us about your sample. The laboratory reviews every request and replies by email. Please wait for the reply before sending the sample.
          </p>
        </div>
        <NewRequestForm renderedAt={formRenderedAt()} />
      </div>
    </main>
  );
}
