import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { isLocale, type Locale } from "@/lib/i18n";

/**
 * Signed-in areas. This is a first, cheap gate: it only sees whether a session cookie exists, not whether
 * the session is valid or what the person may do. Every page, server action and API route still checks the
 * real session and permission on the server (enforced by src/lib/guards.test.ts), so a forged cookie gets
 * no further than the page's own check.
 */
const PRIVATE_LOCALE_AREAS = /^\/(en|bn)\/(dashboard|learn|exam)(\/|$)/;
const isAdmin = (pathname: string) => pathname === "/admin" || pathname.startsWith("/admin/");

function toSignIn(request: NextRequest, locale: Locale, next: string) {
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}/sign-in`;
  url.search = `?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(url);
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedOut = () => !getSessionCookie(request);

  if (isAdmin(pathname)) {
    return signedOut() ? toSignIn(request, "en", `${pathname}${search}`) : NextResponse.next();
  }

  const first = pathname.split("/")[1] ?? "";
  if (isLocale(first)) {
    if (PRIVATE_LOCALE_AREAS.test(pathname) && signedOut()) return toSignIn(request, first, `${pathname}${search}`);
    return NextResponse.next();
  }

  // Unprefixed paths go to /en or /bn, using the saved choice, then the browser's language.
  const saved = request.cookies.get("hrcraft_locale")?.value;
  const accepts = request.headers.get("accept-language") ?? "";
  const locale = saved && isLocale(saved) ? saved : /^bn\b/i.test(accepts) ? "bn" : "en";

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
