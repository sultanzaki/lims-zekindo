"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// Always writes the signed-in user's own row; no user id comes from the client.
export async function setEmailNotificationsAction(formData: FormData) {
  const user = await requireUser();
  const enabled = formData.get("enabled") === "true";
  await prisma.user.update({ where: { id: user.id }, data: { emailNotifications: enabled } });
  await logAudit({ userId: user.id, action: "user.email_notifications_changed", entityType: "User", entityId: user.id, detail: enabled ? "on" : "off" });
  revalidatePath("/profile/notifications");
}
