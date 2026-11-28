"use server";

// The preview form: the real validation rules, and nothing is saved.
import type { SaveClientResult } from "@/app/(freelancer)/clients/actions";
import { validateClient } from "@/lib/clients/schema";

export async function checkClientAction(input: unknown): Promise<SaveClientResult> {
  const checked = validateClient(input);
  if (!checked.ok) return { ok: false, code: "INVALID_INPUT", errors: checked.errors };
  // A name to try the message shown when saving fails.
  if (checked.data.name.toLowerCase() === "fail") return { ok: false, code: "SAVE_FAILED" };
  return { ok: true, client: { ...checked.data, id: "sample", createdAt: new Date().toISOString() } };
}
