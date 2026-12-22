"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { createSession } from "@/lib/auth";
import { createAuthToken, findUsableToken, MIN_PASSWORD_LENGTH } from "@/lib/auth-tokens";
import { emailAuthLink } from "@/lib/account-emails";

export type ResetFormState = { error?: string; sent?: boolean };

const MAX_LINKS_PER_HOUR = 3;

// Public. Answers the same way whether or not the address has an account.
export async function requestPasswordResetAction(_prev: ResetFormState, formData: FormData): Promise<ResetFormState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email) return { error: "Enter your email address." };

  const user = await prisma.user.findFirst({ where: { email, active: true }, select: { id: true, name: true, email: true } });
  if (user) {
    const recent = await prisma.authToken.count({
      where: { userId: user.id, purpose: "reset", createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    });
    if (recent < MAX_LINKS_PER_HOUR) {
      emailAuthLink(user.email, user.name, await createAuthToken(user.id, "reset"), "reset");
    }
  }
  return { sent: true };
}

// Public: the emailed token is the proof of identity.
export async function setPasswordWithTokenAction(token: string, _prev: ResetFormState, formData: FormData): Promise<ResetFormState> {
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (password.length < MIN_PASSWORD_LENGTH) return { error: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
  if (password !== confirm) return { error: "The two passwords don't match." };

  const expired = { error: "This link is no longer valid. Request a new one." };
  const found = await findUsableToken(token);
  if (!found) return expired;

  const passwordHash = await bcrypt.hash(password, 10);
  const done = await prisma.$transaction(async (tx) => {
    // Claiming the row first means a link can only ever be used once.
    const claimed = await tx.authToken.updateMany({ where: { id: found.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count === 0) return false;
    await tx.user.update({
      where: { id: found.userId },
      data: { passwordHash, sessionVersion: { increment: 1 }, failedLoginAttempts: 0, lockedUntil: null },
    });
    await tx.authToken.updateMany({ where: { userId: found.userId, usedAt: null }, data: { usedAt: new Date() } });
    await tx.mobileRefreshToken.updateMany({ where: { userId: found.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    return true;
  });
  if (!done) return expired;

  await logAudit({
    userId: found.userId,
    action: found.purpose === "invite" ? "user.invite_accepted" : "user.password_reset_by_email",
    entityType: "User",
    entityId: found.userId,
  });
  await createSession(found.userId);
  redirect("/dashboard");
}
