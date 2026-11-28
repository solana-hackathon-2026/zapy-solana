import { isAddress, type Address } from "@solana/kit";
import { checkoutStore } from "@/lib/checkout/data";
import { logCheckoutError } from "@/lib/checkout/log";
import { isCurrent, readyWallets } from "@/lib/checkout/quote";
import { invoiceState, recordPayments } from "@/lib/checkout/sync";
import { isId } from "@/lib/invoices/input";
import { getPaymentRequest } from "@/lib/payments";
import { buildCheckoutTransaction, type CheckoutInput } from "@/lib/solana/checkout";
import { findPayments } from "@/lib/solana/find";
import { getDevnetRpc } from "@/lib/solana/rpc";
import { summarizePayments } from "@/lib/solana/verify";
import { getBaseUrl } from "@/lib/url";

// Solana Pay transaction request. Wallets call this cross-origin.
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Accept-Encoding",
  "Cache-Control": "no-store",
};

const error = (code: string, message: string, status: number) =>
  Response.json({ code, message }, { status, headers });

const notFound = () => error("PAYMENT_NOT_FOUND", "Payment request not found", 404);

const checkUnavailable = () => error("CHECK_UNAVAILABLE", "Could not check earlier payments. Try again", 502);

type Context = RouteContext<"/api/pay/[id]">;

type Payment = Omit<CheckoutInput, "payer" | "lifetime"> & {
  label: string;
  /** Why this link cannot charge now, or null when it can. Reads the chain. */
  refusal: () => Promise<Response | null>;
};

const refused = (status: "paid" | "review" | "void") =>
  status === "paid"
    ? error("ALREADY_PAID", "This invoice has already been paid", 409)
    : status === "review"
      ? error("PAYMENT_IN_REVIEW", "A payment was already received and needs review", 409)
      : error("INVOICE_VOID", "This invoice was cancelled", 409);

/** The demo invoice, configured by environment variables. Its payments are not stored. */
async function loadDemo(id: string, reference: string | null): Promise<Payment | null> {
  const payment = await getPaymentRequest(id, reference);
  if (!payment) return null;
  return {
    ...payment,
    // One payment per reference: an old QR or an open tab must not charge twice. Two payers
    // who ask before either transaction is confirmed can still both pass.
    async refusal() {
      const { status } = summarizePayments(await findPayments(payment));
      return status === "pending" ? null : refused(status);
    },
  };
}

/** A stored invoice. Amounts and wallets come from the quote the server saved. */
async function loadInvoice(id: string, reference: string | null): Promise<Payment | null> {
  const store = checkoutStore();
  const invoice = await store.invoice(id);
  if (!invoice) return null;
  const quotes = await store.quotes(invoice);
  const quote = quotes.find((item) => item.reference === reference);
  if (!quote) return null;
  const wallets = readyWallets(invoice);
  return {
    // Public on chain, as the memo: an id, never personal data.
    invoiceId: invoice.id,
    label: `Invoice ${invoice.number}`,
    reference: quote.reference as Address,
    payoutWallet: quote.payoutWallet as Address,
    taxWallet: quote.taxWallet as Address,
    totalUnits: quote.totalUnits,
    mainUnits: quote.mainUnits,
    taxUnits: quote.taxUnits,
    taxPercent: wallets?.taxPercent ?? 0,
    // Checks every quote of the invoice, so an older link that was paid also stops this one.
    async refusal() {
      await recordPayments(store, invoice, quotes);
      const { state } = await invoiceState(store, invoice);
      if (state.status === "paid" || state.status === "review" || state.status === "void") {
        return refused(state.status);
      }
      if (!wallets || !isCurrent(quote, invoice, wallets, new Date())) {
        return error("QUOTE_EXPIRED", "This amount has expired. Reload the payment page", 409);
      }
      return null;
    },
  };
}

async function load(request: Request, context: Context) {
  const { id } = await context.params;
  const reference = new URL(request.url).searchParams.get("ref");
  return isId(id) ? loadInvoice(id, reference) : loadDemo(id, reference);
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}

export async function GET(request: Request, context: Context) {
  let payment: Payment | null;
  try {
    payment = await load(request, context);
  } catch (cause) {
    logCheckoutError("load failed", cause);
    return checkUnavailable();
  }
  if (!payment) return notFound();
  const icon = new URL("/icon.svg", await getBaseUrl()).toString();
  return Response.json({ label: payment.label, icon }, { headers });
}

export async function POST(request: Request, context: Context) {
  let payment: Payment | null;
  try {
    payment = await load(request, context);
  } catch (cause) {
    logCheckoutError("load failed", cause);
    return checkUnavailable();
  }
  if (!payment) return notFound();

  const body: unknown = await request.json().catch(() => null);
  const account = (body as { account?: unknown } | null)?.account;
  if (typeof account !== "string" || !isAddress(account)) {
    return error("INVALID_ACCOUNT", "A valid account is required", 400);
  }
  if (account === payment.payoutWallet || account === payment.taxWallet) {
    return error("PAYER_IS_RECIPIENT", "Pay from a different wallet", 400);
  }

  try {
    const refusal = await payment.refusal();
    if (refusal) return refusal;
  } catch (cause) {
    logCheckoutError("could not check earlier payments", cause);
    return checkUnavailable();
  }

  try {
    const rpc = await getDevnetRpc();
    const { value: lifetime } = await rpc.getLatestBlockhash().send();
    const transaction = await buildCheckoutTransaction({ ...payment, payer: account, lifetime });
    return Response.json({ transaction, message: "Devnet USDC payment" }, { headers });
  } catch (cause) {
    console.error("Could not build payment transaction", cause);
    return error("BUILD_FAILED", "Could not prepare the payment", 502);
  }
}
