// NextResponse: helper for building the response Proxy returns (continue, redirect, or a custom reply).
import { NextResponse } from "next/server";
// NextRequest: the incoming request type. `import type` means it is erased at build time (types only).
import type { NextRequest } from "next/server";

/**
 * Gate for every route matched by `config.matcher` below (the /admin pages).
 * Next.js runs this BEFORE the route renders. It uses HTTP Basic Auth:
 * the browser shows its built-in username/password popup and then sends
 * the credentials on every request in the Authorization header.
 * @param request - The incoming request for an /admin URL.
 * @returns NextResponse.next() to let the request through, or a 401 that asks for a login.
 */
export function proxy(request: NextRequest) {
  // Read the Authorization header the browser sent. It looks like "Basic YWRtaW46c2VjcmV0".
  // If there is none (first visit), use "" so the comparison below simply fails.
  const auth = request.headers.get("authorization") ?? "";

  // Build the header we EXPECT for the correct login. Basic Auth format is
  // "Basic " + base64("username:password"). btoa() does the base64 encoding.
  // Username is hardcoded to "admin"; the password comes from .env.local / Vercel env vars.
  // Note: base64 is encoding, not encryption -- this is only safe over HTTPS (Vercel gives you that).
  if (!process.env.ADMIN_PASSWORD) {
    throw new Error("ADMIN_PASSWORD env var is not set");
  }
  const expected = "Basic " + btoa(`admin:${process.env.ADMIN_PASSWORD}`);

  // Correct credentials: NextResponse.next() means "continue to the page as normal".
  if (auth === expected) return NextResponse.next();

  // Wrong or missing credentials: reply 401 Unauthorized instead of the page.
  return new NextResponse("Auth required", {
    status: 401,
    // This header is what makes the browser show its login popup.
    // "realm" is just a label for the protected area.
    headers: { "WWW-Authenticate": 'Basic realm="admin"' },
  });
}

// Which URLs this Proxy runs on. "/admin/:path*" = /admin and everything under it
// (/admin/review, /admin/questions/3, ...). Every other route skips the Proxy entirely.
// Must be a constant: Next.js reads it at build time.
export const config = { matcher: ["/admin/:path*"] };
