import Link from "next/link";
import { Empty, PageHeader } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Blog" };

export default async function BlogAdmin() {
  await requirePermission("blog.manage");
  const posts = await db.post.findMany({ orderBy: { updatedAt: "desc" }, include: { author: { select: { name: true } } } });
  return (
    <div className="max-w-5xl">
      <PageHeader title="Blog" action={<Link href="/admin/blog/new" className="btn btn-primary btn-sm">New post</Link>} />
      {posts.length === 0 ? <Empty>No posts yet.</Empty> : (
        <div className="card table-scroll">
          <table className="data-table">
            <thead><tr><th>Title</th><th>Languages</th><th>Author</th><th>Updated</th><th>Status</th></tr></thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id}>
                  <td><Link href={`/admin/blog/${post.id}`} className="link">{post.titleEn || post.titleBn}</Link></td>
                  <td>{[post.bodyEn && "EN", post.bodyBn && "BN"].filter(Boolean).join(", ")}</td>
                  <td>{post.author?.name}</td>
                  <td className="whitespace-nowrap">{formatDate("en", post.updatedAt)}</td>
                  <td><span className={`tag ${post.status === "PUBLISHED" ? "tag-accent" : ""}`}>{post.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
