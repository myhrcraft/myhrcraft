import { notFound } from "next/navigation";
import { savePostAction } from "@/actions/admin";
import { PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { BLOG_CATEGORIES } from "@/lib/queries";
import { requirePermission } from "@/lib/session";

export default async function PostEditor({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("blog.manage");
  const { id } = await params;
  const isNew = id === "new";
  const [post, authors] = await Promise.all([
    isNew ? null : db.post.findUnique({ where: { id } }),
    db.user.findMany({ where: { role: { in: ["ADMIN", "MANAGER", "TRAINER"] } }, select: { id: true, name: true } }),
  ]);
  if (!isNew && !post) notFound();
  return (
    <div className="max-w-6xl">
      <PageHeader title={post?.titleEn || post?.titleBn || "New post"} back={{ href: "/admin/blog", label: "Blog" }} />
      <Panel>
        <form action={savePostAction} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={post?.id ?? ""} />
          <p className="text-sm text-muted md:col-span-2">Leave one language empty to publish in the other language only. Titles should be under 60 characters and excerpts under 155, because search results cut off anything longer.</p>
          <TextField name="titleEn" label="Title (English)" maxLength={110} defaultValue={post?.titleEn} />
          <TextField name="titleBn" label="Title (Bangla)" maxLength={110} defaultValue={post?.titleBn} />
          <TextArea name="excerptEn" label="Excerpt (English)" rows={2} defaultValue={post?.excerptEn} />
          <TextArea name="excerptBn" label="Excerpt (Bangla)" rows={2} defaultValue={post?.excerptBn} />
          <TextArea name="bodyEn" label="Article, Markdown (English)" rows={16} defaultValue={post?.bodyEn} />
          <TextArea name="bodyBn" label="Article, Markdown (Bangla)" rows={16} defaultValue={post?.bodyBn} />
          <SelectField name="category" label="Category" defaultValue={post?.category} options={Object.entries(BLOG_CATEGORIES).map(([value, label]) => ({ value, label: label.en }))} />
          <TextField name="tags" label="Tags, separated by commas" defaultValue={post?.tags.join(", ")} />
          <SelectField name="ctaKind" label="Call-to-action box at the end" defaultValue={post?.ctaKind ?? "CONSULTANCY"} options={[{ value: "CONSULTANCY", label: "Book a free HR check" }, { value: "COURSE", label: "Explore courses" }, { value: "PRACTICE", label: "Solve a practice question" }]} />
          <SelectField name="authorId" label="Author" defaultValue={post?.authorId ?? ""} options={authors.map((person) => ({ value: person.id, label: person.name }))} />
          <TextField name="slug" label="URL slug (blank = from title)" defaultValue={post?.slug} />
          <TextField name="coverUrl" type="url" label="Cover image URL" defaultValue={post?.coverUrl ?? ""} />
          <SelectField name="status" label="Status" defaultValue={post?.status ?? "DRAFT"} options={[{ value: "DRAFT", label: "Draft" }, { value: "PUBLISHED", label: "Published" }, { value: "RETIRED", label: "Retired" }]} />
          <div className="md:col-span-2"><SubmitButton className="btn btn-primary btn-sm">Save post</SubmitButton></div>
        </form>
      </Panel>
    </div>
  );
}
