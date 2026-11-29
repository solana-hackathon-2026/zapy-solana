// What a client may contain. The server validates with this: the browser is never trusted.
import { z } from "zod";
import { normalizePhone } from "@/lib/auth/identity";
import { LANGUAGES } from "@/lib/elevenlabs/reminder";

const regions = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });

/** ISO 3166-1 alpha-2. "ZZ" means "unknown region", so it does not count. */
export const isCountryCode = (code: string) => /^[A-Z]{2}$/.test(code) && code !== "ZZ" && Boolean(regions.of(code));

/** A web address with its scheme ("example.com" becomes "https://example.com/"), or null. */
export function normalizeWebsite(input: string): string | null {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(input) ? input : `https://${input}`);
    const isWeb = url.protocol === "https:" || url.protocol === "http:";
    if (!isWeb || url.username || url.password || !url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}

const tooLong = (max: number) => `Use ${max} characters or fewer.`;

/** An optional text field: missing or blank is stored as null. */
function optional<T extends z.ZodType<string, string>>(schema: T) {
  return z.preprocess(
    (value) => (value === undefined || value === null || (typeof value === "string" && !value.trim()) ? null : value),
    // Not a union: that would replace the field's own message with a generic one.
    z.string({ error: "Enter text." }).trim().pipe(schema).nullable(),
  );
}

const optionalText = (max: number) => optional(z.string().max(max, tooLong(max)));

/** Unknown keys, such as an owner id, are dropped. */
export const clientSchema = z.object({
  name: z
    .string({ error: "Enter the client's name." })
    .trim()
    .min(1, "Enter the client's name.")
    .max(120, tooLong(120)),
  legalName: optionalText(200),
  address: optionalText(500),
  vatId: optional(
    z
      .string()
      .max(30, tooLong(30))
      .regex(/^[A-Za-z0-9][A-Za-z0-9 .-]*$/, "Use letters, numbers, spaces, dots and dashes.")
      .transform((value) => value.toUpperCase()),
  ),
  country: z
    .string({ error: "Choose a country." })
    .trim()
    .transform((value) => value.toUpperCase())
    .refine(isCountryCode, "Choose a country."),
  /** Language of the messages to this client: one the voice reminders can speak. */
  language: z.enum(LANGUAGES, { error: "Choose a language." }).default("en"),
  email: optional(z.email("Enter a valid email address.").max(254, tooLong(254))),
  phone: optional(
    z.string().transform((value, context) => {
      const phone = normalizePhone(value);
      if (phone) return phone;
      context.addIssue({ code: "custom", message: "Enter a valid phone number, such as 600 000 000, and check the country code." });
      return z.NEVER;
    }),
  ),
  website: optional(
    z.string().transform((value, context) => {
      const url = value.length <= 300 ? normalizeWebsite(value) : null;
      if (url) return url;
      context.addIssue({ code: "custom", message: "Enter a web address, such as example.com." });
      return z.NEVER;
    }),
  ),
});

export type ClientData = z.infer<typeof clientSchema>;
export type Client = ClientData & { id: string; createdAt: string };
export type ClientErrors = Partial<Record<keyof ClientData, string>>;

export function validateClient(input: unknown): { ok: true; data: ClientData } | { ok: false; errors: ClientErrors } {
  const parsed = clientSchema.safeParse(typeof input === "object" && input !== null ? input : {});
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: ClientErrors = {};
  // The first problem of each field.
  for (const issue of parsed.error.issues) errors[issue.path[0] as keyof ClientData] ??= issue.message;
  return { ok: false, errors };
}
