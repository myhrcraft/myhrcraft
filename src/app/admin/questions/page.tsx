import Link from "next/link";
import { Empty, PageHeader } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { TOPICS } from "@/lib/queries";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Question bank" };

export default async function QuestionBank({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission("questions.manage");
  const { status } = await searchParams;
  const filter = status === "DRAFT" || status === "RETIRED" ? status : "PUBLISHED";
  const [questions, counts] = await Promise.all([
    db.question.findMany({ where: { status: filter }, orderBy: { createdAt: "asc" } }),
    db.question.groupBy({ by: ["status"], _count: { status: true } }),
  ]);
  const countOf = (value: string) => counts.find((row) => row.status === value)?._count.status ?? 0;
  return (
    <div className="max-w-6xl">
      <PageHeader title="Question bank" action={<Link href="/admin/questions/new" className="btn btn-primary btn-sm">New question</Link>} />
      <ul className="mb-4 flex gap-2">
        {["PUBLISHED", "DRAFT", "RETIRED"].map((value) => (
          <li key={value}><Link href={`/admin/questions?status=${value}`} className={`tag min-h-9 px-3 ${filter === value ? "bg-accent! text-accent-ink!" : ""}`}>{value} ({countOf(value)})</Link></li>
        ))}
      </ul>
      {questions.length === 0 ? <Empty>No questions here.</Empty> : (
        <div className="card table-scroll">
          <table className="data-table">
            <thead><tr><th>Question</th><th>Topic</th><th>Level</th><th>Pool</th><th>Slug</th></tr></thead>
            <tbody>
              {questions.map((question) => (
                <tr key={question.id}>
                  <td className="min-w-72"><Link href={`/admin/questions/${question.id}`} className="link">{question.stemEn}</Link></td>
                  <td>{TOPICS[question.topic]?.en ?? question.topic}</td>
                  <td>{question.difficulty}</td>
                  <td>{question.pool}{question.challengeWeek ? `, week ${question.challengeWeek}` : ""}</td>
                  <td><code className="text-xs">{question.slug}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
