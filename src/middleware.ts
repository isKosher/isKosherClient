import { type NextRequest, NextResponse } from "next/server";

/** Every route at or below these paths requires a signed-in user (e.g. /dashboard and /dashboard/create-business). */
const PROTECTED_PREFIXES = ["/dashboard"];
const REDIRECT_WHEN_NOT_AUTHENTICATED_ROUTE = "/login";
const AUTH_COOKIE = "access_token";

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authCookie = request.cookies.get(AUTH_COOKIE);

  if (isProtectedPath(pathname)) {
    if (!authCookie) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = REDIRECT_WHEN_NOT_AUTHENTICATED_ROUTE;
      redirectUrl.search = "";
      return NextResponse.redirect(redirectUrl);
    }
  } else if (pathname === "/login") {
    if (authCookie) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/dashboard";
      redirectUrl.search = "";
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
