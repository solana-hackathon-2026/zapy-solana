// Turns a verified phone number into a Supabase session.
// Design: supabase/README.md, "Login and the freelancers row".
import type { SupabaseClient } from "@supabase/supabase-js";
import type { VerificationMode } from "@/lib/vonage/verification";
import { accountEmail } from "./identity";

/** The simulated mode tried to enter an account that was created with a real SMS. */
export class SimulatedSignInRefused extends Error {
  name = "SimulatedSignInRefused";
}

/** Data of a successful answer. Throws the error otherwise. */
function unwrap<R extends { data: unknown; error: unknown }>(
  result: R,
): Extract<R, { error: null }>["data"] {
  if (result.error) throw result.error;
  return result.data as Extract<R, { error: null }>["data"];
}

/** Email of the account that owns the phone, creating the account if there is none. */
async function findOrCreateEmail(
  admin: SupabaseClient,
  secret: string,
  phone: string,
  mode: VerificationMode,
): Promise<string> {
  const owner = unwrap(
    await admin.from("freelancers").select("id").eq("phone", phone).maybeSingle(),
  );
  if (owner) {
    const { user } = unwrap(await admin.auth.admin.getUserById(owner.id));
    if (!user.email) throw new Error("Account without email");
    return user.email;
  }

  const email = accountEmail(secret, phone);
  const { error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    app_metadata: { sign_in: mode },
  });
  // The user already exists when an earlier sign-up stopped halfway.
  if (error && error.code !== "email_exists") throw error;
  return email;
}

/**
 * `admin` uses the service role. `session` stores the session in cookies.
 * Only call this after the phone number has been verified.
 */
export async function signIn(
  { admin, session }: { admin: SupabaseClient; session: SupabaseClient },
  { secret, phone, mode }: { secret: string; phone: string; mode: VerificationMode },
): Promise<void> {
  const email = await findOrCreateEmail(admin, secret, phone, mode);

  // The one-time link is never sent: the server redeems it itself.
  const { user, properties } = unwrap(
    await admin.auth.admin.generateLink({ type: "magiclink", email }),
  );
  const madeBySimulation = user.app_metadata?.sign_in === "simulated";
  // A simulated code proves nothing about who owns the number.
  if (mode === "simulated" && !madeBySimulation) throw new SimulatedSignInRefused();

  unwrap(
    await admin
      .from("freelancers")
      .upsert({ id: user.id, phone }, { onConflict: "id", ignoreDuplicates: true }),
  );

  // Once a real SMS has proved the number, the simulated mode may not enter any more.
  if (mode === "live" && madeBySimulation) {
    unwrap(await admin.auth.admin.updateUserById(user.id, { app_metadata: { sign_in: "live" } }));
  }

  unwrap(await session.auth.verifyOtp({ token_hash: properties.hashed_token, type: "email" }));
}
