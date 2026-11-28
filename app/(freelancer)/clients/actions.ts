"use server";

// Server Actions for clients. Anyone can send a request to them, so each one checks the
// session (through clientStore) and validates its input, whatever the screen already did.
import { revalidatePath } from "next/cache";
import { clientStore } from "@/lib/clients/data";
import { logClientError } from "@/lib/clients/log";
import { validateClient, type Client, type ClientErrors } from "@/lib/clients/schema";

/** Stable codes. The screens choose the text to show. */
export type ClientFailure =
  | { ok: false; code: "INVALID_INPUT"; errors: ClientErrors }
  | { ok: false; code: "NOT_FOUND" | "HAS_INVOICES" | "SAVE_FAILED" };

export type SaveClientResult = { ok: true; client: Client } | ClientFailure;
export type DeleteClientResult = { ok: true } | ClientFailure;

export async function createClientAction(input: unknown): Promise<SaveClientResult> {
  // Outside "try": without a session it redirects, which must not be caught.
  const store = await clientStore();
  const checked = validateClient(input);
  if (!checked.ok) return { ok: false, code: "INVALID_INPUT", errors: checked.errors };
  try {
    const client = await store.create(checked.data);
    revalidatePath("/clients");
    return { ok: true, client };
  } catch (cause) {
    logClientError("create failed", cause);
    return { ok: false, code: "SAVE_FAILED" };
  }
}

/** Replaces every field of the client. */
export async function updateClientAction(id: string, input: unknown): Promise<SaveClientResult> {
  const store = await clientStore();
  const checked = validateClient(input);
  if (!checked.ok) return { ok: false, code: "INVALID_INPUT", errors: checked.errors };
  try {
    const client = await store.update(id, checked.data);
    if (!client) return { ok: false, code: "NOT_FOUND" };
    revalidatePath("/clients");
    return { ok: true, client };
  } catch (cause) {
    logClientError("update failed", cause);
    return { ok: false, code: "SAVE_FAILED" };
  }
}

export async function deleteClientAction(id: string): Promise<DeleteClientResult> {
  const store = await clientStore();
  try {
    const outcome = await store.remove(id);
    if (outcome === "not_found") return { ok: false, code: "NOT_FOUND" };
    if (outcome === "has_invoices") return { ok: false, code: "HAS_INVOICES" };
    revalidatePath("/clients");
    return { ok: true };
  } catch (cause) {
    logClientError("delete failed", cause);
    return { ok: false, code: "SAVE_FAILED" };
  }
}
