/**
 * Checks a Basic Auth header against ADMIN_PASSWORD.
 * @param authHeader - The request's Authorization header value, or null.
 * @returns True only for the correct admin credentials.
 */
export function isAdmin(authHeader: string | null): boolean {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) throw new Error("ADMIN_PASSWORD env var is not set");
  return authHeader === "Basic " + btoa(`admin:${pw}`);
}