"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { canTriageRequests } from "@/lib/roles";
import { logAudit } from "@/lib/audit";
import { flash } from "@/lib/flash";
import { parseOptionalEmail } from "@/lib/email";
import { notifyUsers } from "@/lib/notify";
import { emailNotices } from "@/lib/email-notifications";
import { emailRequestStatus } from "@/lib/request-emails";
import { handleActionError } from "@/lib/userFacingError";
import { hashIp, newRequestCode, newRequestToken, OPEN_REQUEST_STATUSES, REQUEST_LIMITS } from "@/lib/test-requests";

export type RequestFormState = { error?: string };

const field = (formData: FormData, name: string, max: number) => String(formData.get(name) || "").trim().slice(0, max);

async function notifyTriage(title: string, body: string) {
  const staff = await prisma.user.findMany({
    where: { active: true, accessRole: { in: ["SUPERVISOR", "QA_MANAGER", "ADMIN"] } },
    select: { id: true },
  });
  const userIds = staff.map((u) => u.id);
  await notifyUsers({ userIds, title, body });
  emailNotices([{ userIds, title, body, path: "/requests" }]);
}

// Public: no login. Protected by a honeypot, a minimum fill time and hourly
// limits counted in the database.
export async function submitTestRequestAction(_prev: RequestFormState, formData: FormData): Promise<RequestFormState> {
  if (String(formData.get("company_site") || "")) redirect("/request");
  const renderedAt = Number(formData.get("t"));
  if (!renderedAt || Date.now() - renderedAt < 3000) return { error: "That was very quick. Please check the form and send it again." };

  const name = field(formData, "name", 100);
  const email = parseOptionalEmail(formData.get("email"));
  const sampleName = field(formData, "sampleName", 150);
  const description = field(formData, "description", 2000);
  const testsWanted = field(formData, "testsWanted", 1000);
  if (!name || !sampleName || !description || !testsWanted) return { error: "Please fill in every required field." };
  if (!email?.email) return { error: "Enter a valid email address." };
  const address = email.email;

  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = hashIp(ip);
  const token = newRequestToken();
  let code: string;

  try {
    code = await prisma.$transaction(async (tx) => {
      // One submission at a time, so a burst can't slip past the counts.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('test_request_limit'))`;
      const since = new Date(Date.now() - 60 * 60 * 1000);
      const [byEmail, byIp, total] = await Promise.all([
        tx.testRequest.count({ where: { email: address, createdAt: { gte: since } } }),
        tx.testRequest.count({ where: { ipHash, createdAt: { gte: since } } }),
        tx.testRequest.count({ where: { createdAt: { gte: since } } }),
      ]);
      if (byEmail >= REQUEST_LIMITS.perEmail || byIp >= REQUEST_LIMITS.perIp || total >= REQUEST_LIMITS.total) {
        throw new Error("rate limit");
      }
      const created = await tx.testRequest.create({
        data: {
          code: newRequestCode(),
          token,
          name,
          email: address,
          phone: field(formData, "phone", 40) || null,
          businessUnit: field(formData, "businessUnit", 100) || null,
          sampleName,
          description,
          testsWanted,
          priority: formData.get("priority") === "Urgent" ? "Urgent" : "Routine",
          ipHash,
        },
      });
      return created.code;
    });
  } catch (e) {
    return handleActionError(e);
  }

  emailRequestStatus({ email: address, code, token }, "received");
  await notifyTriage(`New test request ${code}`, `${name} asked for testing of "${sampleName}".`);
  redirect(`/request/${token}`);
}

// Public: the requestor answers a question, using the secret status link.
export async function replyTestRequestAction(token: string, _prev: RequestFormState, formData: FormData): Promise<RequestFormState> {
  const reply = field(formData, "reply", 2000);
  if (!reply) return { error: "Write your answer first." };

  const updated = await prisma.testRequest.updateMany({
    where: { token, status: "Needs Info" },
    data: { status: "New", reply },
  });
  if (updated.count === 0) return { error: "This request is no longer waiting for an answer." };

  const request = await prisma.testRequest.findUnique({ where: { token } });
  if (request) await notifyTriage(`Reply on request ${request.code}`, `${request.name} answered your question about "${request.sampleName}".`);
  revalidatePath(`/request/${token}`);
  return {};
}

export async function decideTestRequestAction(id: string, _prev: RequestFormState, formData: FormData): Promise<RequestFormState> {
  const user = await requireRole(canTriageRequests);
  const decision = formData.get("decision") === "reject" ? "reject" : "info";
  const note = field(formData, "note", 1000);
  if (!note) return { error: decision === "reject" ? "Write the reason for declining." : "Write what you need to know." };

  const status = decision === "reject" ? "Rejected" : "Needs Info";
  const updated = await prisma.testRequest.updateMany({
    where: { id, status: { in: OPEN_REQUEST_STATUSES } },
    data: { status, reviewNote: note, handledBy: user.name, handledAt: new Date(), ...(decision === "info" ? { reply: null } : {}) },
  });
  if (updated.count === 0) return { error: "Someone else already handled this request. Refresh the page." };

  const request = await prisma.testRequest.findUnique({ where: { id } });
  if (request) emailRequestStatus(request, decision === "reject" ? "rejected" : "needsInfo");
  await logAudit({ userId: user.id, action: `request.${decision === "reject" ? "rejected" : "info_asked"}`, entityType: "TestRequest", entityId: id, detail: note });
  await flash(decision === "reject" ? "Request declined" : "Question sent");
  revalidatePath("/requests");
  return {};
}
