import { DEMO_INVOICE_ID, getPaymentRequest } from "@/lib/payments";
import { findPayments } from "@/lib/solana/find";
import { summarizePayments } from "@/lib/solana/verify";

// Risk-test version: reads the chain and does not persist anything yet.
export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("ref");
  const payment = await getPaymentRequest(DEMO_INVOICE_ID, reference);
  if (!payment) return Response.json({ code: "PAYMENT_NOT_FOUND" }, { status: 404 });

  try {
    return Response.json(summarizePayments(await findPayments(payment)));
  } catch (cause) {
    console.error("Verification failed", cause);
    return Response.json({ code: "RPC_UNAVAILABLE" }, { status: 502 });
  }
}
