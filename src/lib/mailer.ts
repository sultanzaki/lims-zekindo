// Sends through Resend's REST API. Without RESEND_API_KEY and EMAIL_FROM it
// does nothing, so local and preview environments never mail anyone.
export type Mail = { to: string; subject: string; html: string };

export function appUrl(): string {
  const explicit = process.env.APP_URL?.replace(/\/+$/, "");
  if (explicit) return explicit;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export async function sendMails(mails: Mail[]): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from || mails.length === 0) return;
  for (let i = 0; i < mails.length; i += 100) {
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          // One bad address must not sink the rest of the batch.
          "x-batch-validation": "permissive",
        },
        body: JSON.stringify(mails.slice(i, i + 100).map((m) => ({ from, to: [m.to], subject: m.subject, html: m.html }))),
        signal: AbortSignal.timeout(10_000),
      });
      const body = await res.text();
      if (!res.ok || body.includes('"errors":[{')) console.error("Resend rejected mail:", res.status, body.slice(0, 500));
    } catch (err) {
      console.error("Resend request failed:", err);
    }
  }
}
