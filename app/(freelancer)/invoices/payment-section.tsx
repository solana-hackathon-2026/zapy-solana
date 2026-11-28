import { ButtonLink, buttonStyles, GlassCard } from "@/components/ui";
import type { PanelPayment } from "@/lib/checkout/panel";
import { explorerTxUrl } from "@/lib/solana/explorer";
import { CopyLink } from "../dashboard/copy-link";

export type PaymentInfo = PanelPayment & {
  /** The full address of the client's payment page. */
  url: string;
};

/** The payment of a stored invoice: its link while open, its transaction once money arrived. */
export function PaymentSection({ status, signature, walletsReady, checkFailed, url }: PaymentInfo) {
  return (
    <GlassCard as="section" aria-labelledby="payment-title" className="flex flex-col gap-3">
      <h2 id="payment-title" className="text-xl font-semibold">
        {status === "open" ? "Payment link" : "Payment"}
      </h2>

      {status === "open" &&
        (walletsReady ? (
          <>
            <p className="text-sm text-fg-muted">
              Send this link to your client. They pay in test USDC on Solana devnet.
            </p>
            <CopyLink url={url} />
          </>
        ) : (
          <>
            <p className="text-fg-muted">
              Your client cannot pay yet. Link your payout and tax wallets first.
            </p>
            <ButtonLink href="/settings" className="self-start">
              Add wallets in Settings
            </ButtonLink>
          </>
        ))}
      {status === "paid" && <p className="text-fg-muted">This invoice has been paid.</p>}
      {status === "review" && (
        <p className="text-fg-muted">
          A payment was received and needs review. Do not ask your client to pay again.
        </p>
      )}
      {status === "void" && <p className="text-fg-muted">This invoice was cancelled.</p>}

      {signature && (
        <a
          className={buttonStyles({ variant: "secondary", className: "self-start" })}
          href={explorerTxUrl(signature)}
          target="_blank"
          rel="noreferrer"
        >
          View transaction
        </a>
      )}
      {checkFailed && (
        <p role="status" className="text-sm text-fg-muted">
          Could not check for payments. Reload to try again.
        </p>
      )}
    </GlassCard>
  );
}
