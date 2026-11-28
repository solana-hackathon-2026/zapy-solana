import { setAttemptCookie } from "@/lib/auth/attempt-cookie";
import { loginContext } from "@/lib/auth/context";
import { logAuthError } from "@/lib/auth/log";
import { requestCode } from "@/lib/auth/login";
import { clientIp, isSameOrigin, readField, reply } from "@/lib/auth/request";
import { VerificationUnavailableError } from "@/lib/vonage";

const statuses = {
  INVALID_PHONE: 400,
  COUNTRY_NOT_SUPPORTED: 400,
  CODE_ALREADY_SENT: 409,
  TOO_MANY_REQUESTS: 429,
  SEND_FAILED: 502,
} as const;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reply({ code: "FORBIDDEN" }, 403);
  const phone = await readField(request, "phone");
  if (phone === null) return reply({ code: "INVALID_PHONE" }, 400);

  try {
    const result = await requestCode(loginContext(), { phone, ip: clientIp(request) });
    if ("attemptId" in result) await setAttemptCookie(result.attemptId);
    if (result.ok) return reply({ code: "CODE_SENT" });
    const retryAfter = "retryAfter" in result ? result.retryAfter : undefined;
    return reply({ code: result.code, retryAfter }, statuses[result.code]);
  } catch (cause) {
    logAuthError("request-code failed", cause);
    const unavailable = cause instanceof VerificationUnavailableError;
    return reply({ code: unavailable ? "UNAVAILABLE" : "SEND_FAILED" }, 503);
  }
}
