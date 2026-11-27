import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

/** Renders staff-written Markdown. Sanitised anyway so a bad paste cannot inject scripts. */
export function renderMarkdown(source: string): string {
  const html = marked.parse(source, { async: false });
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2"]),
    allowedAttributes: { a: ["href", "name", "target", "rel"], img: ["src", "alt", "width", "height", "loading"] },
    transformTags: { img: sanitizeHtml.simpleTransform("img", { loading: "lazy" }) },
  });
}

/** Turns video share links into embeds; anything else plays as a plain video file. */
export function videoEmbed(url: string): { kind: "iframe" | "file"; src: string } {
  const youtube = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (youtube) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${youtube[1]}` };
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return { kind: "iframe", src: `https://player.vimeo.com/video/${vimeo[1]}` };
  // Bunny Stream, the recommended host for paid lessons (see docs/DEPLOY-AWS.md).
  if (/^https:\/\/iframe\.mediadelivery\.net\//.test(url)) return { kind: "iframe", src: url };
  return { kind: "file", src: url };
}
