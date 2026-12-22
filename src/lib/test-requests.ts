import { createHash, randomBytes, randomInt } from "crypto";

export const OPEN_REQUEST_STATUSES = ["New", "Needs Info"];

export const REQUEST_STATUS_STYLE: Record<string, { label: string; bg: string; color: string }> = {
  New: { label: "Waiting for review", bg: "#E8F4FA", color: "#1F6A8A" },
  "Needs Info": { label: "More information needed", bg: "#FEF3E0", color: "#9A6100" },
  Accepted: { label: "Accepted", bg: "#E6F4EA", color: "#1E7A34" },
  Rejected: { label: "Declined", bg: "#FDECEA", color: "#B00016" },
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
