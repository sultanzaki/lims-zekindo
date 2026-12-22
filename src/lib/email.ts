// Optional address field: blank means "no email", anything else must look like
// one. Returns null when the value is present but not a usable address.
export function parseOptionalEmail(raw: unknown): { email: string | null } | null {
  const email = String(raw ?? "").trim().toLowerCase();
  if (!email) return { email: null };
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return null;
  return { email };
}
