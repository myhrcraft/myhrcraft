import { describe, expect, it } from "vitest";
import { can, canAny, isRole, isStaffRole, OWN_ONLY, ownOnly, PERMISSIONS, permissionsFor, ROLES, type Permission } from "@/lib/rbac";

// The whole access table, written out role by role. A change to src/lib/rbac.ts must change this file too,
// so every widening of access is a deliberate, reviewed edit.
const EXPECTED: Record<(typeof ROLES)[number], Permission[]> = {
  // Admins edit any course, so the trainer-only "own courses" permission is the one they do not need.
  ADMIN: (Object.keys(PERMISSIONS) as Permission[]).filter((permission) => permission !== "courses.content.own"),
  MANAGER: [
    "portal.access",
    "leads.manage",
    "slots.manage",
    "clients.manage",
    "files.clients",
    "projects.view",
    "projects.manage",
    "projects.tasks.update",
    "courses.view",
    "learn.preview.any",
    "reviews.moderate",
    "exams.view",
    "certificates.view",
    "certificates.download.any",
    "batches.view",
    "batches.manage",
    "batches.attendance",
    "batches.checkin",
    "blog.manage",
    "orders.view",
    "payments.confirm",
    "users.view",
  ],
  TRAINER: [
    "portal.access",
    "projects.view",
    "projects.tasks.update",
    "courses.view",
    "courses.content.own",
    "work.grade",
    "questions.manage",
    "exams.view",
    "certificates.view",
    "certificates.download.any",
    "challenge.content",
    "challenge.assess",
    "batches.view",
    "batches.attendance",
    "batches.checkin",
    "blog.manage",
  ],
  CLIENT: [],
  LEARNER: [],
};

describe("permission table", () => {
  for (const role of ROLES) {
    it(`${role} holds exactly the expected permissions`, () => {
      expect(permissionsFor(role).sort()).toEqual([...EXPECTED[role]].sort());
    });
  }

  it("keeps money, roles, settings and the audit log with the admin alone", () => {
    for (const permission of ["finance.view", "dashboard.money", "users.manage", "content.manage", "audit.view", "refunds.decide", "coupons.manage", "trainers.manage", "certificates.manage", "courses.create"] as const) {
      expect(PERMISSIONS[permission]).toEqual(["ADMIN"]);
    }
  });

  it("never lets trainers near leads, clients or client files", () => {
    for (const permission of ["leads.manage", "clients.manage", "files.clients", "orders.view", "users.view"] as const) {
      expect(can("TRAINER", permission)).toBe(false);
    }
  });

  it("gives learners and clients no staff access", () => {
    for (const role of ["LEARNER", "CLIENT"]) {
      expect(isStaffRole(role)).toBe(false);
      expect(canAny(role, Object.keys(PERMISSIONS) as Permission[])).toBe(false);
    }
  });
});

describe("own-records rules", () => {
  it("only narrows permissions the role actually holds", () => {
    for (const [permission, roles] of Object.entries(OWN_ONLY)) {
      for (const role of roles ?? []) expect(can(role, permission as Permission)).toBe(true);
    }
  });

  it("limits trainers to their own courses, batches, tasks and grading", () => {
    for (const permission of ["courses.view", "batches.view", "batches.attendance", "projects.view", "projects.tasks.update", "work.grade"] as const) {
      expect(ownOnly("TRAINER", permission)).toBe(true);
      expect(ownOnly("ADMIN", permission)).toBe(false);
    }
  });
});

describe("unknown input", () => {
  it("refuses anything that is not a role", () => {
    for (const value of [undefined, null, "", "admin", "SUPERUSER", "ADMIN ", 1, {}]) {
      expect(isRole(value)).toBe(false);
      expect(can(value as string, "portal.access")).toBe(false);
    }
  });
});
