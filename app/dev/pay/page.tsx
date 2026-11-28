import { notFound } from "next/navigation";
import { PaymentView } from "@/app/pay/[id]/payment-view";
import { GlassCard } from "@/components/ui";
import type { CheckoutState } from "@/lib/checkout/types";

const states: CheckoutState[] = [
  { status: "paid", signature: "sample" },
  { status: "review", signature: "sample", code: "MAIN_AMOUNT_MISMATCH" },
  { status: "expired" },
  { status: "void" },
  { status: "pending" },
];

/** The payment states with sample data, to check them without paying. Development only. */
export default function PayStatesPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6 p-4">
      <h1 className="text-2xl font-bold">Payment states (sample data)</h1>
      {states.map((state) => (
        <GlassCard key={state.status} as="section" className="flex flex-col items-center gap-4 text-center">
          <PaymentView state={state} amount="1.100000 USDC" retryHref="/dev/pay">
            <p className="text-fg-muted">QR code and wallet button go here.</p>
          </PaymentView>
        </GlassCard>
      ))}
    </main>
  );
}
