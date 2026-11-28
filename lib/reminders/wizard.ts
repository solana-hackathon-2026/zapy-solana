// Rules of the step-by-step "new voice message" page, kept apart from React so they are easy to test.

/** kind, reason, details, voice, create. */
export const STEP_COUNT = 5;
export const REASON_STEP = 1;
export const CREATE_STEP = STEP_COUNT - 1;
/** Every step folded: only the final message is open. */
export const ALL_DONE = STEP_COUNT;

/**
 * The step to open after pressing Continue on `from`.
 * It jumps back to where you were before editing, but never past a missing reason, and never
 * folds the create step while there is no preview (otherwise "Generate preview" is unreachable).
 */
export function nextStep(from: number, furthest: number, state: { hasReason: boolean; hasPreview: boolean }): number {
  if (!state.hasReason) return REASON_STEP;
  const target = Math.max(from + 1, furthest);
  return state.hasPreview ? Math.min(target, ALL_DONE) : Math.min(target, CREATE_STEP);
}

/** The furthest step still reached after the preview was thrown away. */
export const furthestWithoutPreview = (furthest: number) => Math.min(furthest, CREATE_STEP);

/** Limits of /api/reminders/preview, so the page catches them before the server does. */
export const LIMITS = { name: 60, invoiceNumber: 30, maxAmountEurCents: 100_000_000 } as const;

export type DetailsInput = {
  clientName: string;
  freelancerName: string;
  invoiceNumber: string;
  amount: string;
  dueDate: string;
};

/** What is wrong with the invoice details, in plain words, or null when they are fine. */
export function detailsProblem(form: DetailsInput): string | null {
  const client = form.clientName.trim();
  const me = form.freelancerName.trim();
  const invoice = form.invoiceNumber.trim();
  if (!client || !me || !invoice) return "Fill in every field.";
  if (client.length > LIMITS.name || me.length > LIMITS.name) return `Names can be at most ${LIMITS.name} characters.`;
  if (invoice.length > LIMITS.invoiceNumber) return `The invoice number can be at most ${LIMITS.invoiceNumber} characters.`;
  const cents = Math.round(Number(form.amount) * 100);
  if (!Number.isFinite(cents) || cents <= 0) return "The amount must be more than 0.";
  if (cents > LIMITS.maxAmountEurCents) return "The amount can be at most €1,000,000.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dueDate)) return "Pick a due date.";
  return null;
}
