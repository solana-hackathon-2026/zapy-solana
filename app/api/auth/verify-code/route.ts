import { SimulatedSignInRefused, signIn } from "@/lib/auth/account";
import { clearAttemptCookie, readAttemptCookie } from "@/lib/auth/attempt-cookie";
import { loginContext } from "@/lib/auth/context";
import { logAuthError } from "@/lib/auth/log";
import { verifyCode } from "@/lib/auth/login";
import { isSameOrigin, readField, reply } from "@/lib/auth/request";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { VerificationUnavailableError } from "@/lib/vonage";

const statuses = {
  INVALID_CODE: 400,
  WRONG_CODE: 400,
  CODE_EXPIRED: 410,
  TOO_MANY_ATTEMPTS: 429,
  CHECK_FAILED: 502,
} as const;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reply({ code: "FORBIDDEN" }, 403);
  const code = await readField(request, "code");
  if (code === null) return reply({ code: "INVALID_CODE" }, 400);

  try {
    const context = loginContext();
    const attemptId = await readAttemptCookie();
    if (!attemptId) return reply({ code: "CODE_EXPIRED" }, 410);

    const result = await verifyCode(context, { attemptId, code });
    if (!result.ok) {
      const attemptsLeft = "attemptsLeft" in result ? result.attemptsLeft : undefined;
      return reply({ code: result.code, attemptsLeft }, statuses[result.code]);
    }

    await signIn(
      { admin: createAdminClient(), session: await createSessionClient() },
      { secret: context.secret, phone: result.phone, mode: context.mode },
    );
    await clearAttemptCookie();
    return reply({ code: "SIGNED_IN" });
  } catch (cause) {
    logAuthError("verify-code failed", cause);
    if (cause instanceof SimulatedSignInRefused) {
      return reply({ code: "SIMULATED_NOT_ALLOWED" }, 403);
    }
    const unavailable = cause instanceof VerificationUnavailableError;
    return reply({ code: unavailable ? "UNAVAILABLE" : "SIGN_IN_FAILED" }, 503);
  }
}
