// Login attempts in Supabase. The client must use the service role.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AttemptStore } from "./login";

const TABLE = "login_attempts";

/** Throws the database error, which `logAuthError` reduces to its code. */
function unwrap<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

export function createAttemptStore(db: SupabaseClient): AttemptStore {
  return {
    async create({ phone, phoneHash, ipHash, mode }) {
      const result = unwrap(
        await db.rpc("create_login_attempt", {
          p_phone_hash: phoneHash,
          p_ip_hash: ipHash,
          p_phone: phone,
          p_mode: mode,
        }),
      ) as { allowed: boolean; id: string; retry_after: number };
      return result.allowed
        ? { allowed: true, id: result.id }
        : { allowed: false, retryAfter: result.retry_after };
    },

    async findPending(phoneHash, mode) {
      const row = unwrap(
        await db
          .from(TABLE)
          .select("id, request_id")
          .eq("mode", mode)
          .eq("phone_hash", phoneHash)
          .eq("status", "sent")
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      );
      return row ? { id: row.id, requestId: row.request_id } : null;
    },

    async markSent(id, requestId) {
      unwrap(await db.from(TABLE).update({ status: "sent", request_id: requestId }).eq("id", id));
    },

    async close(id, status) {
      unwrap(await db.from(TABLE).update({ status, phone: null }).eq("id", id));
    },

    async claimCheck(id, mode) {
      const result = unwrap(await db.rpc("claim_login_check", { p_id: id, p_mode: mode })) as {
        state: "ok" | "exhausted" | "expired";
        phone: string;
        request_id: string;
        checks_left: number;
      };
      if (result.state !== "ok") return { state: result.state };
      return {
        state: "ok",
        phone: result.phone,
        requestId: result.request_id,
        checksLeft: result.checks_left,
      };
    },

    async complete(id) {
      const rows = unwrap(
        await db
          .from(TABLE)
          .update({ status: "verified", phone: null })
          .eq("id", id)
          .eq("status", "sent")
          .select("id"),
      );
      return rows?.length === 1;
    },
  };
}
