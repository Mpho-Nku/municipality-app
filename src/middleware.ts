import { NextRequest, NextResponse } from "next/server";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "X-XSS-Protection": "1; mode=block",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(self)",
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Block admin routes at the edge — no DB hit needed for the cookie check.
  // The individual pages do a full auth check; this just stops unauthenticated
  // traffic from ever reaching the Node runtime.
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const adminToken = request.cookies.get("admin_token")?.value;
    const hasSession = request.cookies.get("authjs.session-token") ??
                       request.cookies.get("__Secure-authjs.session-token");

    if (!adminToken && !hasSession) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Add security headers to every response
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }

  // Cache public, non-personalised endpoints at the CDN layer
  if (pathname === "/collections" || pathname.startsWith("/api/collections")) {
    response.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  }

  return response;
}

export const config = {
  matcher: [
    // Run on everything except Next.js internals and static files
    "/((?!_next/static|_next/image|favicon.ico|public/).*)",
  ],
};
