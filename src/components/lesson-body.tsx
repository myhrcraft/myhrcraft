import type { Locale } from "@/lib/i18n";
import { renderMarkdown, videoEmbed } from "@/lib/markdown";

export function LessonBody({ videoUrl, body, title }: { locale: Locale; videoUrl: string | null; body: string; title: string }) {
  const embed = videoUrl ? videoEmbed(videoUrl) : null;
  return (
    <div className="space-y-6">
      {embed && (
        <div className="aspect-video overflow-hidden bg-black">
          {embed.kind === "iframe" ? (
            <iframe
              src={embed.src}
              title={title}
              className="size-full"
              loading="lazy"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <video src={embed.src} controls preload="metadata" className="size-full" controlsList="nodownload" />
          )}
        </div>
      )}
      {body && <div className="prose-hr" dangerouslySetInnerHTML={{ __html: renderMarkdown(body) }} />}
    </div>
  );
}
