// Who the panel says is using it: the sidebar entry and the avatar.
export type PanelUser = {
  /** Null until the freelancer saves a name in Settings. */
  name: string | null;
  /** The small line under the name. */
  detail: string;
};

export const UNNAMED_TITLE = "Your account";

/** Fewer digits than this is not a real number: showing four of them would show most of it. */
const MIN_PHONE_DIGITS = 8;

/**
 * From the stored profile. Only the last four digits of the phone ever leave this function,
 * and only when there is no name to show.
 */
export function panelUser(profile: { displayName?: string | null; phone?: string | null } = {}): PanelUser {
  const name = profile.displayName?.trim() || null;
  const digits = profile.phone?.replace(/\D/g, "") ?? "";
  const detail = !name && digits.length >= MIN_PHONE_DIGITS ? `Phone ending ${digits.slice(-4)}` : "Freelancer";
  return { name, detail };
}
