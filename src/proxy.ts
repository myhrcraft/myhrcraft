import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/lib/i18n";

/** Sends unprefixed paths to /en or /bn, using the saved choice, then the browser's language. */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isLocale(pathname.split("/")[1] ?? "")) return NextResponse.next();

  const saved = request.cookies.get("hrcraft_locale")?.value;
  const accepts = request.headers.get("accept-language") ?? "";
  const locale = saved && isLocale(saved) ? saved : /^bn\b/i.test(accepts) ? "bn" : "en";

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|admin|_next|.*\\..*).*)"],
};
