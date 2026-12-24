import { createHash, randomBytes, randomInt } from "crypto";

export const OPEN_REQUEST_STATUSES = ["New", "Needs Info"];

export const REQUEST_STATUS_STYLE: Record<string, { label: string; bg: string; color: string }> = {
  New: { label: "Waiting for review", bg: "var(--color-brand-100)", color: "var(--color-brand-700)" },
  "Needs Info": { label: "More information needed", bg: "var(--color-warn-bg)", color: "var(--color-warn-fg)" },
  Accepted: { label: "Accepted", bg: "var(--color-ok-bg)", color: "var(--color-ok-fg)" },
  Rejected: { label: "Declined", bg: "var(--color-bad-bg)", color: "var(--color-bad-fg)" },
};

// Limits for the public form, per rolling hour.
export const REQUEST_LIMITS = { perEmail: 3, perIp: 5, total: 40 };

export function newRequestToken() {
  return randomBytes(24).toString("base64url");
}

export function newRequestCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "REQ-" + Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
}

export function hashIp(ip: string) {
  return createHash("sha256").update(`${process.env.SESSION_SECRET ?? ""}:${ip}`).digest("hex");
}

export function formRenderedAt() {
  return Date.now();
}
