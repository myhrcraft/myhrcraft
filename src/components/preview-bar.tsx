import Link from "next/link";
import { PREVIEW } from "@/lib/preview";

/** Only ever shows in UI preview mode, so nobody mistakes sample data for the real thing. */
export function PreviewBar({ locale = "en" }: { locale?: string }) {
  if (!PREVIEW) return null;
  return (
    <div className="theme-dark no-print flex flex-wrap items-center justify-between gap-x-4 px-4 py-1 text-xs">
      <span className="text-muted">UI preview: sample data on this computer only</span>
      <span className="flex gap-4">
        <Link href="/admin" className="link">Admin portal</Link>
        <Link href={`/${locale}/preview`} className="link">All pages</Link>
      </span>
    </div>
  );
}
