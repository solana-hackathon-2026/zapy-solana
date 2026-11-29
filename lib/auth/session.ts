import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";

/** Id of the signed-in freelancer, from a verified token. Null without a valid session. */
export async function getFreelancerId(): Promise<string | null> {
  // Sessions belong to a request: never answer this at build time.
  await connection();
  try {
    const { data } = await (await createSessionClient()).auth.getClaims();
    return data?.claims.sub ?? null;
  } catch {
    return null;
  }
}

/**
 * For panel pages and their data. Call it wherever freelancer data is read: the proxy alone
 * is not the protection.
 */
export async function requireFreelancer(): Promise<string> {
  const id = await getFreelancerId();
  if (!id) redirect("/login");
  return id;
}
