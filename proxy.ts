// NextResponse: helper for building the response Proxy returns (continue, redirect, or a custom reply).
import { NextResponse } from "next/server";
// NextRequest: the incoming request type. `import type` means it is erased at build time (types only).
import type { NextRequest } from "next/server";
import { isAdmin } from "./lib/admin-auth";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const limiter = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, "15 m"),
});

/**
 * Gate for every route matched by `config.matcher` below (the /admin pages).
 * Next.js runs this BEFORE the route renders. It uses HTTP Basic Auth:
 * the browser shows its built-in username/password popup and then sends
 * the credentials on every request in the Authorization header.
 * @param request - The incoming request for an /admin URL.
 * @returns NextResponse.next() to let the request through, or a 401 that asks for a login.
 */
export async function proxy(request: NextRequest) {
  const auth = request.headers.get("authorization");

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const key = `admin:${ip}`; // name of this IP's failure counter in Redis

  // 1) Blocked? getRemaining only READS the count, it does not add to it.
  const { remaining } = await limiter.getRemaining(key);
  if (remaining <= 0) {
    return new NextResponse("Too many attempts", { status: 429 });
  }

  // Correct credentials: let the request continue to the page.
  if (isAdmin(auth)) return NextResponse.next();

  // Wrong password: limit() ADDS 1. Skip it when there is no header,
  //    because the first visit has none, and that visit is just what makes the popup appear.
  if (auth) await limiter.limit(key);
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
