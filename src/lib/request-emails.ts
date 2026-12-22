import { appUrl, sendMails } from "@/lib/mailer";
import { renderEmail } from "@/lib/email-template";
import { later } from "@/lib/email-notifications";

export type RequestEmailEvent = "received" | "needsInfo" | "rejected";

// The "received" email deliberately repeats nothing the visitor typed: anyone
// can enter any address in the public form, so it must not carry their words.
export function emailRequestStatus(
  request: { email: string; code: string; token: string; reviewNote?: string | null },
  event: RequestEmailEvent
) {
  const note = (request.reviewNote ?? "").replace(/\s*—\s*/g, ", ");
  const copy = {
    received: {
      subject: "Permintaan Uji Anda Telah Kami Terima",
      eyebrow: "Test Request",
      tone: "info" as const,
      title: "Your Request Has Been Received",
      body: "Dengan hormat, permintaan uji Anda telah kami terima dan akan ditinjau oleh tim laboratorium. Status permintaan dapat dipantau melalui tautan di bawah ini.",
      cta: "Lihat Status Permintaan",
    },
    needsInfo: {
      subject: "Permintaan Uji Anda Memerlukan Informasi Tambahan",
      eyebrow: "Information Needed",
      tone: "warning" as const,
      title: "We Need More Information",
      body: `Dengan hormat, kami memerlukan informasi tambahan sebelum permintaan uji Anda dapat diproses. Catatan dari laboratorium: ${note}`,
      cta: "Kirim Jawaban",
    },
    rejected: {
      subject: "Permintaan Uji Anda Tidak Dapat Diproses",
      eyebrow: "Test Request",
      tone: "danger" as const,
      title: "Your Request Was Declined",
      body: `Dengan hormat, permintaan uji Anda belum dapat kami proses. Catatan dari laboratorium: ${note}`,
      cta: "Lihat Permintaan",
    },
  }[event];

  later(async () => {
    await sendMails([
      {
        to: request.email,
        subject: `${copy.subject}: ${request.code}`,
        html: renderEmail({
          eyebrow: copy.eyebrow,
          tone: copy.tone,
          title: copy.title,
          body: copy.body,
          meta: [["Request", request.code]],
          cta: { label: copy.cta, url: `${appUrl()}/request/${request.token}` },
          footer: ["Email ini dikirim karena alamat Anda dicantumkan pada formulir permintaan uji Zekindo LIMS."],
        }),
      },
    ]);
  });
}
