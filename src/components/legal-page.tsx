import { PageHero } from "@/components/page-hero";
import { LEGAL } from "@/content/legal";
import type { Locale } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";

export function LegalPageView({ locale, slug }: { locale: Locale; slug: keyof typeof LEGAL & string }) {
  const page = LEGAL[slug];
  return (
    <>
      <PageHero title={page.title[locale]} sub={page.description[locale]} />
      <div className="wrap section">
        <div className="prose-hr" dangerouslySetInnerHTML={{ __html: renderMarkdown(page.body[locale]) }} />
      </div>
    </>
  );
}
