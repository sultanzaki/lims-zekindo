// The one email layout. Every notification fills in the same slots.
import { appUrl } from "@/lib/mailer";

export type EmailItem = { title: string; body: string; url: string };

export type EmailContent = {
  eyebrow: string;
  tone: "info" | "warning" | "success" | "danger";
  title: string;
  verdict?: "Pass" | "Fail";
  body?: string;
  meta?: [string, string][];
  items?: EmailItem[];
  cta: { label: string; url: string };
  footer: string[];
};

const TONES = {
  info: ["#E8F4FA", "#1A5F7A"],
  warning: ["#FDF3E3", "#B06B00"],
  success: ["#E6F4EA", "#1E7A34"],
  danger: ["#FDECEA", "#B00016"],
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function renderEmail(c: EmailContent): string {
  const e = escapeHtml;
  const [bg, fg] = TONES[c.tone];
  const pill = c.verdict
    ? `<span style="display:inline-block;margin-left:8px;padding:3px 10px;border-radius:999px;background:${TONES[c.verdict === "Pass" ? "success" : "danger"][0]};color:${TONES[c.verdict === "Pass" ? "success" : "danger"][1]};font-size:11px;">${c.verdict}</span>`
    : "";
  const meta = c.meta?.length
    ? `<tr><td style="padding:0 26px 22px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F9FA;border-radius:10px;padding:8px 16px;">${c.meta
        .map(
          ([label, value]) =>
            `<tr><td style="padding:6px 0;font-size:11px;font-weight:600;color:#8A9BA5;text-transform:uppercase;">${e(label)}</td><td align="right" style="padding:6px 0;font-size:12.5px;font-weight:600;color:#1a1d21;">${e(value)}</td></tr>`
        )
        .join("")}</table></td></tr>`
    : "";
  const items = (c.items ?? [])
    .map(
      (i) =>
        `<tr><td style="padding:0 26px 12px;"><div style="border:1px solid #E3EAEF;border-radius:10px;padding:12px 14px;"><a href="${e(i.url)}" style="font-size:13px;font-weight:700;color:#1A5F7A;text-decoration:none;">${e(i.title)}</a><div style="font-size:12.5px;line-height:1.6;color:#3a4249;margin-top:4px;">${e(i.body)}</div></div></td></tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#EDEFF1;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #E3EAEF;border-radius:12px;">
<tr><td style="padding:22px 26px 18px;border-bottom:1px solid #E3EAEF;"><img src="${e(appUrl())}/zekindo-logo.png" alt="Zekindo Chemicals" width="104" style="display:block;height:auto;"></td></tr>
<tr><td style="padding:26px 26px 4px;"><span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${bg};color:${fg};font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">${e(c.eyebrow)}</span></td></tr>
<tr><td style="padding:12px 26px 6px;font-size:19px;font-weight:700;color:#1a1d21;">${e(c.title)}${pill}</td></tr>
${c.body ? `<tr><td style="padding:0 26px 20px;font-size:13.5px;line-height:1.65;color:#3a4249;">${e(c.body)}</td></tr>` : ""}
${meta}${items}
<tr><td style="padding:6px 26px 28px;"><a href="${e(c.cta.url)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#1A5F7A;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;">${e(c.cta.label)} &rarr;</a></td></tr>
<tr><td style="padding:18px 26px 24px;border-top:1px solid #E3EAEF;font-size:11px;line-height:1.7;color:#8A9BA5;">${c.footer.map(e).join("<br>")}</td></tr>
</table></body></html>`;
}
