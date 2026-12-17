import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Turns any string into a fixed 32-byte SHA-256 digest.
 * @param s - The string to hash.
 * @returns A 32-byte Buffer.
 */
function hash(s: string): Buffer {
  return createHash("sha256").update(s).digest();
}

/**
 * Checks a Basic Auth header against ADMIN_USERNAME and ADMIN_PASSWORD.
 * @param authHeader - The request's Authorization header value, or null.
 * @returns True only for the correct admin credentials.
 */
export function isAdmin(authHeader: string | null): boolean {
  const user = process.env.ADMIN_USERNAME;
  const pw = process.env.ADMIN_PASSWORD;
  if (!user || !pw) throw new Error("ADMIN_USERNAME / ADMIN_PASSWORD not set");
  
  const expected = "Basic " + btoa(`${user}:${pw}`);
  return timingSafeEqual(hash(authHeader ?? ""), hash(expected));
}
