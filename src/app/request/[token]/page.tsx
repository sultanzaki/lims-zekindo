import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { REQUEST_STATUS_STYLE } from "@/lib/test-requests";
import { ReplyRequestForm } from "@/components/RequestForms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Request Status" };

export default async function RequestStatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const request = await prisma.testRequest.findUnique({
    where: { token },
    include: { sample: { select: { id: true, accessCode: true } } },
  });
  if (!request) notFound();
  const status = REQUEST_STATUS_STYLE[request.status] ?? REQUEST_STATUS_STYLE.New;

  return (
    <main className="min-h-screen bg-page px-4 py-8">
      <div className="max-w-[560px] mx-auto flex flex-col gap-4">
        <Image src="/zekindo-logo.png" alt="Zekindo Chemicals" width={120} height={40} className="h-auto w-[120px]" />
        <div className="bg-card border border-line rounded-card shadow-raise p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-caption text-fg-muted font-semibold uppercase tracking-wide">{request.code}</div>
              <h1 className="text-title font-bold text-fg">{request.sampleName}</h1>
              <div className="text-label text-fg-muted">Sent {formatDateTime(request.createdAt)}</div>
            </div>
            <span className="text-caption font-semibold px-2.5 py-1 rounded-full whitespace-nowrap" style={{ background: status.bg, color: status.color }}>
              {status.label}
            </span>
          </div>

          {request.reviewNote && (request.status === "Needs Info" || request.status === "Rejected") && (
            <div className="border border-line-soft rounded-card p-3.5">
              <div className="text-caption text-fg-muted font-semibold uppercase tracking-wide">Message from the laboratory</div>
              <p className="text-body text-fg mt-1 whitespace-pre-wrap">{request.reviewNote}</p>
            </div>
          )}

          {request.status === "Needs Info" && <ReplyRequestForm token={request.token} />}

          {request.sample?.accessCode && (
            <Link href={`/track?id=${request.sample.id}&code=${request.sample.accessCode}`} className="text-center bg-action text-action-fg rounded-full py-3 text-body font-semibold">
              Track sample {request.sample.id}
            </Link>
          )}

          <p className="text-label text-fg-muted">Keep this page&apos;s link. It always shows the latest status.</p>
        </div>
      </div>
    </main>
  );
}
