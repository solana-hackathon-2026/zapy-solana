import { isAddress } from "@solana/kit";
import { getPaymentRequest } from "@/lib/payments";
import { buildPaymentTransaction } from "@/lib/solana/build";
import { getDevnetRpc } from "@/lib/solana/rpc";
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

type Context = RouteContext<"/api/pay/[id]">;

async function load(request: Request, context: Context) {
  const { id } = await context.params;
  return getPaymentRequest(id, new URL(request.url).searchParams.get("ref"));
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}

export async function GET(request: Request, context: Context) {
  const payment = await load(request, context);
  if (!payment) return error("PAYMENT_NOT_FOUND", "Payment request not found", 404);
  const icon = new URL("/icon.svg", await getBaseUrl()).toString();
  return Response.json({ label: payment.label, icon }, { headers });
}

export async function POST(request: Request, context: Context) {
  const payment = await load(request, context);
  if (!payment) return error("PAYMENT_NOT_FOUND", "Payment request not found", 404);

  const body: unknown = await request.json().catch(() => null);
  const account = (body as { account?: unknown } | null)?.account;
  if (typeof account !== "string" || !isAddress(account)) {
    return error("INVALID_ACCOUNT", "A valid account is required", 400);
  }
  if (account === payment.payoutWallet || account === payment.taxWallet) {
    return error("PAYER_IS_RECIPIENT", "Pay from a different wallet", 400);
  }

  try {
    const rpc = await getDevnetRpc();
    const { value: lifetime } = await rpc.getLatestBlockhash().send();
    const transaction = await buildPaymentTransaction({ ...payment, payer: account, lifetime });
    return Response.json({ transaction, message: "Devnet USDC payment" }, { headers });
  } catch (cause) {
    console.error("Could not build payment transaction", cause);
    return error("BUILD_FAILED", "Could not prepare the payment", 502);
  }
}
