"use client";

import { type ReactNode, useEffect, useState } from "react";
import type { PaymentSummary } from "@/lib/solana/verify";

const labels = {
  pending: "Waiting for payment...",
  paid: "Paid",
  review: "Payment received, needs review",
};

type Props = {
  reference: string;
  initial: PaymentSummary;
  /** The ways to pay. Shown only while nothing has been received. */
  children: ReactNode;
};

export default function PaymentStatus({ reference, initial, children }: Props) {
  const [state, setState] = useState<PaymentSummary>(initial);

  useEffect(() => {
    if (state.status === "paid") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const response = await fetch(`/api/verify?ref=${reference}`, { cache: "no-store" });
        if (response.ok && active) setState(await response.json());
      } catch {
        // Network error: try again on the next tick.
      }
      if (active) timer = setTimeout(poll, 4000);
    }
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [reference, state.status]);

  return (
    <>
      {state.status === "pending" && children}
      <div role="status" className="font-medium">
        <p>{labels[state.status]}</p>
        {state.status !== "pending" && (
          <>
            <p className="text-sm text-fg-muted">Do not pay again.</p>
            <a
              className="text-sm underline"
              href={`https://explorer.solana.com/tx/${state.signature}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
            >
              View transaction
            </a>
          </>
        )}
      </div>
    </>
  );
}
