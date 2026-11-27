// Pure rules for consultancy projects and trainer fees. No database, so they can be unit-tested.

export const PROJECT_ORDER = ["ACTIVE", "PLANNED", "ON_HOLD", "DONE"] as const;

/** What the client still owes. An advance above the agreed fee is not a negative due. */
export function projectBalance(project: { feeBdt: number; paidBdt: number }): number {
  return Math.max(0, project.feeBdt - project.paidBdt);
}

/** Finished work is never late, and work with no date cannot be. */
export function isLate(item: { status: string; dueOn: Date | null }, now: Date): boolean {
  return item.status !== "DONE" && item.dueOn !== null && item.dueOn.getTime() < now.getTime();
}

export function taskProgress(tasks: { status: string; dueOn: Date | null }[], now: Date) {
  return {
    done: tasks.filter((task) => task.status === "DONE").length,
    total: tasks.length,
    late: tasks.filter((task) => isLate(task, now)).length,
  };
}

/** Active work first, finished work last, and within each group the nearest deadline first. */
export function sortProjects<T extends { status: string; dueOn: Date | null }>(projects: T[]): T[] {
  const rank = (status: string) => {
    const index = PROJECT_ORDER.indexOf(status as (typeof PROJECT_ORDER)[number]);
    return index === -1 ? PROJECT_ORDER.length : index;
  };
  const time = (date: Date | null) => date?.getTime() ?? Number.POSITIVE_INFINITY;
  return [...projects].sort((a, b) => rank(a.status) - rank(b.status) || time(a.dueOn) - time(b.dueOn));
}

/** Fees for sessions that have been assigned, split by whether they have been paid out. */
export function trainerFees(assignments: { feeBdt: number; paidAt: Date | null }[]) {
  return assignments.reduce(
    (sum, row) => (row.paidAt ? { ...sum, paid: sum.paid + row.feeBdt } : { ...sum, owed: sum.owed + row.feeBdt }),
    { owed: 0, paid: 0 },
  );
}
