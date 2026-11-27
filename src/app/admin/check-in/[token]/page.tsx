import { CheckCircle, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { notFound } from "next/navigation";
import { checkInAction } from "@/actions/admin";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Check-in" };

// Scanning a ticket QR opens this page. It only shows the result; a tap records attendance,
// so a link preview or a double scan cannot check someone in by accident.
export default async function CheckInPage({ params }: { params: Promise<{ token: string }> }) {
  await requirePermission("batches.checkin");
  const { token } = await params;
  const registration = await db.registration.findUnique({ where: { ticketToken: token }, include: { batch: true } });
  if (!registration) notFound();
  const valid = registration.status === "CONFIRMED";
  return (
    <div className="max-w-md">
      <div className={`rounded-card p-6 ${valid ? "bg-accent-soft" : "bg-warn-soft"}`}>
        {valid ? <CheckCircle size={40} className="text-accent" aria-hidden /> : <WarningCircle size={40} className="text-warn" aria-hidden />}
        <h1 className="mt-2 text-2xl">{registration.name}</h1>
        <p>{registration.batch.titleEn}</p>
        <p className="mt-1 text-sm">{valid ? "Ticket is valid" : `Ticket is not valid: ${registration.status}`}</p>
      </div>
      <div className="mt-4">
        {registration.attendedAt ? (
          <p className="font-semibold">Already checked in at {formatDate("en", registration.attendedAt, true)}</p>
        ) : valid ? (
          <form action={checkInAction}>
            <input type="hidden" name="token" value={token} />
            <SubmitButton className="btn btn-primary w-full">Check in</SubmitButton>
          </form>
        ) : null}
      </div>
    </div>
  );
}
