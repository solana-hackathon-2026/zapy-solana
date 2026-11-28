import { logAuthError } from "@/lib/auth/log";
import { isSameOrigin, reply } from "@/lib/auth/request";
import { createSessionClient } from "@/lib/supabase/server";

/** Posted by a plain form, so it answers with a redirect. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reply({ code: "FORBIDDEN" }, 403);
  try {
    // This browser only; other devices stay signed in.
    const { error } = await (await createSessionClient()).auth.signOut({ scope: "local" });
    if (error) throw error;
  } catch (cause) {
    logAuthError("sign-out failed", cause);
    return reply({ code: "SIGN_OUT_FAILED" }, 502);
  }
  return new Response(null, { status: 303, headers: { Location: "/login" } });
}
