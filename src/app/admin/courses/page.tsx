import Link from "next/link";
import { Empty, PageHeader } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatBdt } from "@/lib/i18n";
import { can } from "@/lib/rbac";
import { limitedToOwn, requirePermission } from "@/lib/session";

export const metadata = { title: "Courses" };

export default async function CoursesAdmin() {
  const me = await requirePermission("courses.view");
  // Trainers see only the courses they teach.
  const courses = await db.course.findMany({ where: limitedToOwn(me, "courses.view") ? { trainerId: me.id } : {}, orderBy: [{ sort: "asc" }, { createdAt: "desc" }], include: { _count: { select: { enrollments: true } } } });
  return (
    <div className="max-w-5xl">
      <PageHeader title="Online courses" action={can(me.role, "courses.create") ? <Link href="/admin/courses/new" className="btn btn-primary btn-sm">New course</Link> : undefined} />
      {courses.length === 0 ? <Empty>No courses yet.</Empty> : (
        <div className="card table-scroll">
          <table className="data-table">
            <thead><tr><th>Course</th><th>Fee</th><th>Enrolled</th><th>Status</th></tr></thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.id}>
                  <td><Link href={`/admin/courses/${course.id}`} className="link">{course.titleEn}</Link></td>
                  <td>{formatBdt("en", course.priceBdt)}</td>
                  <td className="tabular-nums">{course._count.enrollments}</td>
                  <td><span className={`tag ${course.published ? "tag-accent" : ""}`}>{course.published ? "Published" : "Draft"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
