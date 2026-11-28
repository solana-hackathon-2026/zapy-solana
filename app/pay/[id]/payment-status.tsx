"use client";

import { useEffect, useState } from "react";
import type { PaymentSummary } from "@/lib/solana/verify";
import { PaymentView, type PaymentViewProps } from "./payment-view";

type Props = Omit<PaymentViewProps, "state"> & { reference: string; initial: PaymentSummary };

export default function PaymentStatus({ reference, initial, ...view }: Props) {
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

  return <PaymentView state={state} {...view} />;
}
