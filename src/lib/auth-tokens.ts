import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/db";

export const TOKEN_LIFETIME_MS = { reset: 30 * 60 * 1000, invite: 3 * 24 * 60 * 60 * 1000 };
export type TokenPurpose = keyof typeof TOKEN_LIFETIME_MS;
export const MIN_PASSWORD_LENGTH = 8;

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Returns the secret to put in the emailed link; only its hash is kept. */
export async function createAuthToken(userId: string, purpose: TokenPurpose) {
  const token = randomBytes(32).toString("base64url");
  await prisma.authToken.create({
    data: { userId, purpose, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TOKEN_LIFETIME_MS[purpose]) },
  });
  return token;
}

/** The unused, unexpired token of an active user, or null. */
export function findUsableToken(token: string) {
  return prisma.authToken.findFirst({
    where: { tokenHash: hashToken(token), usedAt: null, expiresAt: { gt: new Date() }, user: { active: true } },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}
