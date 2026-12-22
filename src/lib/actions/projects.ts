"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { flash } from "@/lib/flash";
import { canEditProject } from "@/lib/projects";
import { parseJakartaLocalDateTime } from "@/lib/tz";

export type ProjectFormState = { error?: string };

async function readFields(formData: FormData) {
  const name = String(formData.get("name") || "").trim().slice(0, 150);
  const objective = String(formData.get("objective") || "").trim().slice(0, 2000);
  const date = String(formData.get("targetDate") || "");
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? parseJakartaLocalDateTime(`${date}T00:00`) : null;
  const memberIds = formData.getAll("memberIds").map(String);
  // Only real, active accounts can be added.
  const members = await prisma.user.findMany({ where: { id: { in: memberIds }, active: true }, select: { id: true } });
  return { name, objective, targetDate, memberIds: members.map((m) => m.id) };
}

async function editableProject(projectId: string) {
  const user = await requireUser();
  const project = await prisma.project.findUnique({ where: { id: projectId }, include: { members: true } });
  if (!project || !canEditProject(user, project)) return null;
  return { user, project };
}

const DENIED = { error: "You can't change this project." };

function refresh(projectId: string) {
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
}

export async function createProjectAction(_prev: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  const user = await requireUser();
  const { name, objective, targetDate, memberIds } = await readFields(formData);
  if (!name || !objective) return { error: "Enter a name and an objective." };

  const project = await prisma.project.create({
    data: {
      name,
      objective,
      targetDate,
      ownerId: user.id,
      members: { create: memberIds.filter((id) => id !== user.id).map((userId) => ({ userId })) },
    },
  });
  await logAudit({ userId: user.id, action: "project.created", entityType: "Project", entityId: project.id, detail: name });
  await flash("Project created");
  revalidatePath("/projects");
  redirect(`/projects/${project.id}`);
}

export async function updateProjectAction(projectId: string, _prev: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  const access = await editableProject(projectId);
  if (!access) return DENIED;
  const { name, objective, targetDate, memberIds } = await readFields(formData);
  if (!name || !objective) return { error: "Enter a name and an objective." };

  await prisma.project.update({
    where: { id: projectId },
    data: {
      name,
      objective,
      targetDate,
      members: { deleteMany: {}, create: memberIds.filter((id) => id !== access.project.ownerId).map((userId) => ({ userId })) },
    },
  });
  await logAudit({ userId: access.user.id, action: "project.updated", entityType: "Project", entityId: projectId, detail: name });
  await flash("Project saved");
  refresh(projectId);
  return {};
}

export async function setProjectStatusAction(projectId: string, _prev: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  const access = await editableProject(projectId);
  if (!access) return DENIED;
  const done = formData.get("status") === "Done";
  const conclusion = String(formData.get("conclusion") || "").trim().slice(0, 4000);
  if (done && !conclusion) return { error: "Write the conclusion before closing the project." };

  await prisma.project.update({ where: { id: projectId }, data: done ? { status: "Done", conclusion } : { status: "Active" } });
  await logAudit({ userId: access.user.id, action: done ? "project.closed" : "project.reopened", entityType: "Project", entityId: projectId });
  await flash(done ? "Project closed" : "Project reopened");
  refresh(projectId);
  return {};
}

export async function addProjectSampleAction(projectId: string, _prev: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  const access = await editableProject(projectId);
  if (!access) return DENIED;
  const sampleId = String(formData.get("sampleId") || "").trim().toUpperCase();
  if (!sampleId) return { error: "Choose a sample." };

  // A sample belongs to one project; moving it means removing it first.
  const added = await prisma.sample.updateMany({ where: { id: sampleId, projectId: null }, data: { projectId } });
  if (added.count === 0) return { error: "That sample doesn't exist or is already in a project." };

  await logAudit({ userId: access.user.id, action: "project.sample_added", entityType: "Project", entityId: projectId, detail: sampleId });
  refresh(projectId);
  revalidatePath(`/samples/${sampleId}`);
  return {};
}

export async function removeProjectSampleAction(projectId: string, sampleId: string) {
  const access = await editableProject(projectId);
  if (!access) return;
  await prisma.sample.updateMany({ where: { id: sampleId, projectId }, data: { projectId: null } });
  await logAudit({ userId: access.user.id, action: "project.sample_removed", entityType: "Project", entityId: projectId, detail: sampleId });
  refresh(projectId);
  revalidatePath(`/samples/${sampleId}`);
}
