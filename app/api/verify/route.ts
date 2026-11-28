import { DEMO_INVOICE_ID, getPaymentRequest } from "@/lib/payments";
import { findPayments } from "@/lib/solana/find";

// Risk-test version: reads the chain and does not persist anything yet.
export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("ref");
  const payment = await getPaymentRequest(DEMO_INVOICE_ID, reference);
  if (!payment) return Response.json({ code: "PAYMENT_NOT_FOUND" }, { status: 404 });

  try {
    const found = await findPayments(payment);
    const valid = found.find((p) => p.result.ok);
    if (valid) return Response.json({ status: "paid", signature: valid.signature });
    const first = found[0];
    if (first && !first.result.ok) {
      return Response.json({ status: "review", signature: first.signature, code: first.result.code });
    }
    return Response.json({ status: "pending" });
  } catch (cause) {
    console.error("Verification failed", cause);
    return Response.json({ code: "RPC_UNAVAILABLE" }, { status: 502 });
  }
}
