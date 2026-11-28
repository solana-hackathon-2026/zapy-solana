import type { ReactNode } from "react";
import { ButtonLink, buttonStyles } from "@/components/ui";
import type { CheckoutState } from "@/lib/checkout/types";

export type PaymentViewProps = {
  state: CheckoutState;
  /** The amount to pay, ready to read, with its currency. */
  amount: string;
  /** Where to get a new amount once this one expired. */
  retryHref?: string;
  /** The ways to pay. Shown only while nothing has been received. */
  children?: ReactNode;
};

const explorerUrl = (signature: string) =>
  `https://explorer.solana.com/tx/${signature}?cluster=devnet`;

/** What the payer sees in each state. No data fetching, so it can be previewed and tested. */
export function PaymentView({ state, amount, retryHref, children }: PaymentViewProps) {
  return (
    <>
      {state.status === "pending" && children}
      <div role="status" className="flex w-full flex-col items-center gap-3">
        {state.status === "pending" && <p className="font-medium">Waiting for payment...</p>}
        {state.status === "paid" && (
          <div data-paid className="flex w-full flex-col items-center gap-3 py-6">
            <span className="flex size-20 items-center justify-center rounded-full bg-success/12 text-success">
              <svg viewBox="0 0 24 24" className="size-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <h2 className="text-2xl font-bold">Payment complete</h2>
            <p className="text-3xl font-bold text-success tabular-nums">{amount}</p>
            <p className="text-fg-muted">
              The freelancer and the tax wallet received their shares. You can close this page.
            </p>
            {state.signature && (
              <a
                className={buttonStyles({ variant: "secondary", size: "lg", className: "w-full" })}
                href={explorerUrl(state.signature)}
                target="_blank"
                rel="noreferrer"
              >
                View transaction
              </a>
            )}
            <ButtonLink href="/" size="lg" className="w-full">
              Back to Zapy
            </ButtonLink>
          </div>
        )}
        {state.status === "review" && (
          <>
            <p className="font-medium">Payment received, needs review</p>
            <p className="text-sm text-fg-muted">Do not pay again.</p>
            {state.signature && (
              <a className="text-sm underline" href={explorerUrl(state.signature)} target="_blank" rel="noreferrer">
                View transaction
              </a>
            )}
          </>
        )}
        {state.status === "expired" && (
          <>
            <p className="font-medium">This amount has expired</p>
            <p className="text-sm text-fg-muted">
              If you already paid, do not pay again. Otherwise, get the current amount.
            </p>
            {retryHref && (
              <a className={buttonStyles({ size: "lg", className: "w-full" })} href={retryHref}>
                Get a new amount
              </a>
            )}
          </>
        )}
        {state.status === "void" && (
          <>
            <p className="font-medium">This invoice was cancelled</p>
            <p className="text-sm text-fg-muted">There is nothing to pay.</p>
          </>
        )}
      </div>
    </>
  );
}
