const BASE = "http://local.invalid";

/**
 * The page to return to after signing in, or null when it could lead off this site.
 * Only same-site paths pass. A plain "starts with one slash" test is not enough: browsers read "/\evil.com"
 * and "/<tab>/evil.com" as "//evil.com", another site. Resolving the path against a placeholder origin and
 * checking it stayed there catches every such form.
 */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  if (/[\u0000-\u001f\u007f]/.test(next)) return null;
  try {
    const url = new URL(next, BASE);
    if (url.origin !== BASE) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
