"use client";

import { useEffect, useState } from "react";
import type { CheckoutState } from "@/lib/checkout/types";
import { PaymentView, type PaymentViewProps } from "./payment-view";

type Props = Omit<PaymentViewProps, "state"> & {
  reference: string;
  /** For a stored invoice. Without it, the demo payment is checked. */
  invoiceId?: string;
  initial: CheckoutState;
};

export default function PaymentStatus({ reference, invoiceId, initial, ...view }: Props) {
  const [state, setState] = useState<CheckoutState>(initial);

  useEffect(() => {
    // Nothing else can happen to these. A payment in review can still be followed by a good one.
    if (state.status === "paid" || state.status === "expired" || state.status === "void") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const query = new URLSearchParams({ ref: reference, ...(invoiceId && { invoice: invoiceId }) });
        const response = await fetch(`/api/verify?${query}`, { cache: "no-store" });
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
  }, [reference, invoiceId, state.status]);

  return <PaymentView state={state} {...view} />;
}
