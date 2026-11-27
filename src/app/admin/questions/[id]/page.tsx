import { notFound } from "next/navigation";
import { saveQuestionAction } from "@/actions/admin";
import { CheckboxField, PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { TOPICS, type QuestionOption } from "@/lib/queries";
import { requirePermission } from "@/lib/session";

const options = (values: string[]) => values.map((value) => ({ value, label: value }));

export default async function QuestionEditor({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("questions.manage");
  const { id } = await params;
  const isNew = id === "new";
  const question = isNew ? null : await db.question.findUnique({ where: { id } });
  if (!isNew && !question) notFound();
  const stored = (question?.options as unknown as QuestionOption[] | undefined) ?? [];
  return (
    <div className="max-w-5xl">
      <PageHeader title={isNew ? "New question" : "Edit question"} back={{ href: "/admin/questions", label: "Question bank" }} />
      <Panel>
        <form action={saveQuestionAction} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={question?.id ?? ""} />
          <TextArea name="stemEn" label="Question (English)" rows={3} required defaultValue={question?.stemEn} />
          <TextArea name="stemBn" label="Question (Bangla)" rows={3} defaultValue={question?.stemBn} />
          <TextArea name="optionsEn" label="Options, one per line (English)" rows={5} required defaultValue={stored.map((o) => o.en).join("\n")} />
          <TextArea name="optionsBn" label="Options, one per line, same order (Bangla)" rows={5} defaultValue={stored.map((o) => o.bn).join("\n")} />
          <TextField name="correct" type="number" min={1} label="Correct option number" hint="1 is the first line." required defaultValue={question ? question.correctIndex + 1 : 1} />
          <TextField name="slug" label="URL slug (blank = from question)" defaultValue={question?.slug} />
          <TextArea name="explanationEn" label="Explanation (English)" rows={4} defaultValue={question?.explanationEn} />
          <TextArea name="explanationBn" label="Explanation (Bangla)" rows={4} defaultValue={question?.explanationBn} />
          <SelectField name="topic" label="Topic" defaultValue={question?.topic} options={Object.entries(TOPICS).map(([value, label]) => ({ value, label: label.en }))} />
          <SelectField name="difficulty" label="Difficulty" defaultValue={question?.difficulty ?? "EASY"} options={options(["EASY", "MEDIUM", "HARD"])} />
          <SelectField name="pool" label="Used in" hint="Keep exam questions out of the public practice pool, or candidates will see them first." defaultValue={question?.pool ?? "PRACTICE"} options={options(["PRACTICE", "EXAM", "BOTH"])} />
          <SelectField name="status" label="Status" hint="Retired questions leave the pool but past results stay valid." defaultValue={question?.status ?? "DRAFT"} options={options(["DRAFT", "PUBLISHED", "RETIRED"])} />
          <TextField name="challengeWeek" type="number" min={1} max={4} label="30-day weekly quiz (1-4)" hint="Blank if not part of a weekly quiz." defaultValue={question?.challengeWeek ?? ""} />
          <CheckboxField name="isPublicPage" label="Public page that search engines can index" defaultChecked={question?.isPublicPage} />
          <div className="md:col-span-2"><SubmitButton className="btn btn-primary btn-sm">Save question</SubmitButton></div>
        </form>
      </Panel>
    </div>
  );
}
