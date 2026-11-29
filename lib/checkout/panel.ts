// What the panel shows about the payment of one stored invoice.
import type { StoredInvoiceStatus } from "@/lib/ui/invoice-status";
import { logCheckoutError } from "./log";
import { readyWallets } from "./quote";
import { invoiceState, recordPayments } from "./sync";
import type { CheckoutStore } from "./types";

/** How long the invoice page waits for the chain before showing what is already recorded. */
export const CHECK_TIMEOUT_MS = 6_000;

export type PanelPayment = {
  status: StoredInvoiceStatus;
  /** The transaction that paid the invoice or put it in review. */
  signature?: string;
  /** False only when the freelancer is known to be missing wallets. */
  walletsReady: boolean;
  /** The chain or the payment records could not be read, so the status may be old. */
  checkFailed: boolean;
};

function withTimeout(work: Promise<void>, ms: number) {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/**
 * Records payments that arrived while nobody had the payment page open, then reports the
 * invoice's state. It uses the service role: call it only with an invoice already read with
 * the owner's session. It does not throw, so the invoice page always loads.
 */
export async function panelPayment(
  createStore: () => CheckoutStore,
  { id, status }: { id: string; status: StoredInvoiceStatus },
  timeoutMs = CHECK_TIMEOUT_MS,
): Promise<PanelPayment> {
  const result: PanelPayment = { status, walletsReady: true, checkFailed: false };
  const failed = (event: string, cause: unknown) => {
    logCheckoutError(event, cause);
    result.checkFailed = true;
  };

  try {
    const store = createStore();
    const invoice = await store.invoice(id);
    if (!invoice) return result;
    result.status = invoice.status;
    result.walletsReady = readyWallets(invoice) !== null;

    // A paid or cancelled invoice only needs what is already recorded.
    if (invoice.status === "open" || invoice.status === "review") {
      try {
        const check = async () => recordPayments(store, invoice, await store.quotes(invoice));
        await withTimeout(check(), timeoutMs);
      } catch (cause) {
        failed("could not check earlier payments", cause);
      }
    }

    const { state } = await invoiceState(store, invoice);
    // A cancelled invoice stays cancelled, whatever money arrived for it.
    if (invoice.status !== "void") {
      if (state.status === "paid" || state.status === "review") result.status = state.status;
      if ("signature" in state) result.signature = state.signature;
    }
  } catch (cause) {
    failed("could not read the payment state", cause);
  }
  return result;
}
