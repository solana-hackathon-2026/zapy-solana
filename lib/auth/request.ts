// Checks shared by the auth routes.

/** True when the request comes from a page of this site. Browsers set Origin on every POST. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Address used for the per-IP limit. Vercel writes this header itself; elsewhere a client
 * could forge it, and the other limits still apply.
 */
export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** A short string field of a JSON body, or null. */
export async function readField(request: Request, name: string): Promise<string | null> {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null) return null;
  const value = (body as Record<string, unknown>)[name];
  return typeof value === "string" && value.length <= 40 ? value : null;
}

export function reply(body: object, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}
