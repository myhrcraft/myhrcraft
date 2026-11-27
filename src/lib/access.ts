// Record-level checks: a permission says what kind of thing a role may touch, these say which ones.
// Trainers hold several permissions for their own courses, batches, tasks and learners' work only.
import { db } from "@/lib/db";
import { can, ownOnly, type Permission } from "@/lib/rbac";
import type { SessionUser } from "@/lib/session";

type Who = Pick<SessionUser, "id" | "role">;

async function courseTrainer(courseId: string) {
  const course = await db.course.findUnique({ where: { id: courseId }, select: { trainerId: true } });
  return course ? course.trainerId : undefined;
}

/** Holds the permission, and the owner check passes where the role is limited to its own records. */
function scoped(user: Who, permission: Permission, ownerId: string | null | undefined) {
  if (!can(user.role, permission)) return false;
  return !ownOnly(user.role, permission) || (ownerId != null && ownerId === user.id);
}

/** May open this course in the admin portal. */
export async function canViewCourse(user: Who, courseId: string) {
  const trainerId = await courseTrainer(courseId);
  return trainerId !== undefined && scoped(user, "courses.view", trainerId);
}

/** May change this course's modules and lessons. */
export async function canEditCourseContent(user: Who, courseId: string) {
  if (can(user.role, "courses.content.any")) return (await courseTrainer(courseId)) !== undefined;
  if (!can(user.role, "courses.content.own")) return false;
  const trainerId = await courseTrainer(courseId);
  return trainerId != null && trainerId === user.id;
}

/** May open the course as a learner would, without enrolling. */
export function canPreviewCourse(user: Who, course: { trainerId: string | null }) {
  if (can(user.role, "learn.preview.any")) return true;
  return can(user.role, "courses.content.own") && course.trainerId === user.id;
}

/** The course a module belongs to, or null. */
export async function moduleCourseId(moduleId: string) {
  const module = await db.module.findUnique({ where: { id: moduleId }, select: { courseId: true } });
  return module?.courseId ?? null;
}

/** The course a lesson belongs to, or null. */
export async function lessonCourseId(lessonId: string) {
  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, select: { module: { select: { courseId: true } } } });
  return lesson?.module.courseId ?? null;
}

/** For a batch permission: holds it, and the batch is theirs where that is required. */
export async function canUseBatch(user: Who, permission: "batches.view" | "batches.attendance", batchId: string) {
  const batch = await db.batch.findUnique({ where: { id: batchId }, select: { trainerId: true } });
  return batch !== null && scoped(user, permission, batch.trainerId);
}

/** May grade this assignment submission, or read its file. */
export async function canGradeSubmission(user: Who, submission: { lessonId: string }) {
  if (!can(user.role, "work.grade")) return false;
  if (!ownOnly(user.role, "work.grade")) return true;
  const courseId = await lessonCourseId(submission.lessonId);
  return courseId !== null && (await courseTrainer(courseId)) === user.id;
}

/** May open this project. Trainers see only projects with a task assigned to them. */
export async function canViewProject(user: Who, projectId: string) {
  if (!can(user.role, "projects.view")) return false;
  if (!ownOnly(user.role, "projects.view")) return (await db.project.count({ where: { id: projectId } })) > 0;
  return (await db.projectTask.count({ where: { projectId, assigneeId: user.id } })) > 0;
}

/** May change this task's status. */
export async function canUpdateTask(user: Who, taskId: string) {
  const task = await db.projectTask.findUnique({ where: { id: taskId }, select: { assigneeId: true } });
  return task !== null && scoped(user, "projects.tasks.update", task.assigneeId);
}
