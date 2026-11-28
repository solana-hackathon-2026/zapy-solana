"use client";

import { useEffect, useState } from "react";

type Status = { status: "pending" | "paid" | "review"; signature?: string };

const labels = {
  pending: "Waiting for payment...",
  paid: "Paid",
  review: "Payment received, needs review",
};

export default function PaymentStatus({ reference }: { reference: string }) {
  const [state, setState] = useState<Status>({ status: "pending" });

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
    <div role="status" className="font-medium">
      <p>{labels[state.status]}</p>
      {state.signature && (
        <a
          className="text-sm underline"
          href={`https://explorer.solana.com/tx/${state.signature}?cluster=devnet`}
          target="_blank"
          rel="noreferrer"
        >
          View transaction
        </a>
      )}
    </div>
  );
}
