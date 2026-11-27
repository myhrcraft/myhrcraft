import { saveChallengeDayAction } from "@/actions/admin";
import { Empty, PageHeader } from "@/components/admin-ui";
import { TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "30-day content" };

export default async function ChallengeContent() {
  await requirePermission("challenge.content");
  const days = await db.challengeDay.findMany({ orderBy: { day: "asc" } });
  return (
    <div className="max-w-5xl">
      <PageHeader title="30-day content" />
      <p className="mb-4 text-muted">Replace the starter text with your trainers' lessons and add a video to each chip.</p>
      {days.length === 0 ? <Empty>Run the seed script to load the 30-day curriculum.</Empty> : (
        <div className="space-y-2">
          {days.map((day) => (
            <details key={day.day} className="card">
              <summary className="cursor-pointer p-4 font-semibold">
                Day {day.day}: {day.titleEn} <span className="tag ms-2">{day.kind}</span> {day.videoUrl && <span className="tag tag-accent ms-1">Video</span>}
              </summary>
              <form action={saveChallengeDayAction} className="grid gap-4 border-t border-line p-4 md:grid-cols-2">
                <input type="hidden" name="day" value={day.day} />
                <TextArea id={`ce-${day.day}`} name="contentEn" label="Lesson, Markdown (English)" rows={5} defaultValue={day.contentEn} />
                <TextArea id={`cb-${day.day}`} name="contentBn" label="Lesson, Markdown (Bangla)" rows={5} defaultValue={day.contentBn} />
                <TextArea id={`te-${day.day}`} name="taskEn" label="Task (English)" rows={3} defaultValue={day.taskEn} />
                <TextArea id={`tb-${day.day}`} name="taskBn" label="Task (Bangla)" rows={3} defaultValue={day.taskBn} />
                <div className="md:col-span-2"><TextField id={`v-${day.day}`} name="videoUrl" label="Video URL" defaultValue={day.videoUrl ?? ""} /></div>
                <SubmitButton className="btn btn-primary btn-sm justify-self-start">Save day {day.day}</SubmitButton>
              </form>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
