import { z } from "zod";

export const MAX_NAME_LENGTH = 60;

/** The name without surrounding spaces, or null when it is empty or too long. */
export function parseDisplayName(input: unknown): string | null {
  const parsed = z.string().trim().min(1).max(MAX_NAME_LENGTH).safeParse(input);
  return parsed.success ? parsed.data : null;
}
