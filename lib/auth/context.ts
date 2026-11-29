import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  cancelVerification,
  checkVerification,
  startVerification,
  verificationMode,
  VerificationUnavailableError,
} from "@/lib/vonage";
import { authSecret } from "./identity";
import type { LoginContext } from "./login";
import { createAttemptStore } from "./store";

/** Everything a login step needs. Throws when sign-in cannot work here. */
export function loginContext(): LoginContext {
  const secret = authSecret(process.env);
  if (!secret) throw new VerificationUnavailableError("AUTH_SECRET is missing or too short");
  if (!isSupabaseConfigured(process.env)) {
    throw new VerificationUnavailableError("Supabase is not configured");
  }
  return {
    env: process.env,
    secret,
    mode: verificationMode(),
    store: createAttemptStore(createAdminClient()),
    verifier: { start: startVerification, check: checkVerification, cancel: cancelVerification },
  };
}
