import { after } from "next/server";
import { prisma } from "@/lib/db";
import { appUrl, sendMails, type Mail } from "@/lib/mailer";
import { renderEmail } from "@/lib/email-template";
import { verdictOf } from "@/lib/spec";
import { formatDateTime } from "@/lib/format";

// Which moments email the requestor. Flip one to false to stop sending it.
const REQUESTOR_EMAIL_EVENTS = { received: true, completed: true, rejected: true };
export type RequestorEvent = keyof typeof REQUESTOR_EMAIL_EVENTS;

export type Notice = { userIds: string[]; title: string; body: string; sampleId?: string; path?: string };

const noDash = (text: string, joiner: string) => text.replace(/\s*—\s*/g, joiner);

// Runs after the response is sent; an email problem never fails the action.
export function later(job: () => Promise<void>) {
  const safe = () => job().catch((err) => console.error("Email job failed:", err));
  try {
    after(safe);
  } catch {
    void safe();
  }
}

// One email per person, however many notices they have in this batch.
export function emailNotices(notices: Notice[]) {
  if (notices.length === 0) return;
  later(async () => {
    const users = await prisma.user.findMany({
      where: { id: { in: [...new Set(notices.flatMap((n) => n.userIds))] }, active: true, emailNotifications: true },
      select: { id: true, email: true },
    });
    const footer = [
      "Anda menerima email ini karena terdaftar sebagai pengguna Zekindo LIMS.",
      "Pengiriman email dapat diatur melalui menu Notification Settings.",
    ];
    const urlFor = (n: Notice) => `${appUrl()}${n.path ?? (n.sampleId ? `/samples/${n.sampleId}` : "/notifications")}`;
    const mails: Mail[] = [];
    for (const user of users) {
      const mine = notices.filter((n) => n.userIds.includes(user.id));
      if (mine.length === 0) continue;
      const single = mine.length === 1 ? mine[0] : null;
      const title = single ? noDash(single.title, ": ") : `${mine.length} Lab Notifications`;
      mails.push({
        to: user.email,
        subject: title,
        html: renderEmail({
          eyebrow: "Lab Notification",
          tone: "warning",
          title,
          ...(single
            ? {
                body: noDash(single.body, ", "),
                meta: single.sampleId ? [["Sample ID", single.sampleId]] : [],
                cta: { label: single.path ? "Open in LIMS" : single.sampleId ? "View Sample" : "View Notifications", url: urlFor(single) },
              }
            : {
                items: mine.map((n) => ({ title: noDash(n.title, ": "), body: noDash(n.body, ", "), url: urlFor(n) })),
                cta: { label: "View Notifications", url: `${appUrl()}/notifications` },
              }),
          footer,
        }),
      });
    }
    await sendMails(mails);
  });
}

export function emailRequestor(sampleId: string, event: RequestorEvent) {
  if (!REQUESTOR_EMAIL_EVENTS[event]) return;
  later(async () => {
    const sample = await prisma.sample.findUnique({ where: { id: sampleId }, include: { tests: true } });
    if (!sample?.requestorEmail || !sample.accessCode) return;

    const name = noDash(sample.name || sample.type, ", ");
    const verdicts = sample.tests.map((t) => verdictOf(t));
    const copy = {
      received: {
        subject: "Sample Anda Telah Diterima",
        eyebrow: "Sample Received",
        tone: "info" as const,
        title: "Your Sample Has Been Received",
        body: `Dengan hormat, sample Anda ${name} telah kami terima dan tercatat di laboratorium. Anda dapat memantau perkembangannya sewaktu-waktu melalui tautan di bawah ini tanpa perlu masuk ke akun.`,
        date: ["Diterima", formatDateTime(sample.receivedDate)],
        cta: "Lihat Status Sample",
        verdict: undefined,
      },
      completed: {
        subject: "Hasil Sample Anda Telah Tersedia",
        eyebrow: "Result Ready",
        tone: "success" as const,
        title: "Your Results Are Ready",
        body: `Dengan hormat, pengujian untuk sample Anda ${name} telah selesai dan disetujui oleh QA. Anda dapat melihat ringkasan hasil melalui tautan di bawah ini tanpa perlu masuk ke akun.`,
        date: ["Disetujui", formatDateTime(sample.approvedAt ?? new Date())],
        cta: "Lihat Hasil",
        // Only state a verdict when the specs support it for every test.
        verdict: verdicts.includes("Fail")
          ? ("Fail" as const)
          : verdicts.length > 0 && verdicts.every((v) => v === "Pass")
            ? ("Pass" as const)
            : undefined,
      },
      rejected: {
        subject: "Sample Anda Tidak Dapat Disetujui",
        eyebrow: "Sample Rejected",
        tone: "danger" as const,
        title: "Your Sample Has Been Rejected",
        body: `Dengan hormat, sample Anda ${name} tidak dapat disetujui pada tahap peninjauan. Mohon menghubungi tim laboratorium untuk informasi lebih lanjut.`,
        date: ["Diperbarui", formatDateTime(new Date())],
        cta: "Lihat Status Sample",
        verdict: undefined,
      },
    }[event];

    await sendMails([
      {
        to: sample.requestorEmail,
        subject: `${copy.subject}: ${sample.id}`,
        html: renderEmail({
          eyebrow: copy.eyebrow,
          tone: copy.tone,
          title: copy.title,
          verdict: copy.verdict,
          body: copy.body,
          meta: [["Sample ID", sample.id], ["Type", noDash(sample.type, ", ")], [copy.date[0], copy.date[1]]],
          cta: { label: copy.cta, url: `${appUrl()}/track?id=${sample.id}&code=${sample.accessCode}` },
          footer: [
            "Email ini dikirim karena Anda tercatat sebagai requestor untuk sample ini.",
            "Mohon simpan tautan di atas karena akan selalu menampilkan status terbaru.",
          ],
        }),
      },
    ]);
  });
}
