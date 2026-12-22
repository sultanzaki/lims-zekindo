import { canReviewAsSupervisor } from "@/lib/roles";

/** The owner, members, Supervisors and Admins may change a project. */
export function canEditProject(
  user: { id: string; accessRole: string },
  project: { ownerId: string; members: { userId: string }[] }
) {
  return project.ownerId === user.id || project.members.some((m) => m.userId === user.id) || canReviewAsSupervisor(user.accessRole);
}
