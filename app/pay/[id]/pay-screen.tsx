import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge, GlassCard } from "@/components/ui";
import { formatUnits, USDC_DECIMALS } from "@/lib/money";
import { HomeLogo } from "./home-logo";

export const usdc = (units: bigint) => `${formatUnits(units, USDC_DECIMALS)} USDC`;

type Props = {
  /** The network, in a few words. */
  badge: string;
  simulatedRate: boolean;
  title: string;
  /** Who is charging, and for what. */
  from?: string | null;
  description?: string;
  eurCents: bigint;
  /** Absent while there is no quote to show. */
  amounts?: { totalUnits: bigint; mainUnits: bigint; taxUnits: bigint };
  /** The payment card. */
  children: ReactNode;
};

/** The public payment page: the invoice on one side, the payment on the other. */
export function PayScreen({ badge, simulatedRate, title, from, description, eurCents, amounts, children }: Props) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="glass relative mx-2 mt-2 flex items-center justify-between gap-3 rounded-card px-4 py-3 md:mx-4 md:mt-4 md:px-6">
        <HomeLogo />
        <div className="flex items-center gap-2">
          <Badge tone="warning" className="whitespace-nowrap">
            <span className="sm:hidden">{badge}</span>
            <span className="hidden sm:inline">
              {badge}
              {simulatedRate && " · simulated rate"}
            </span>
          </Badge>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-start gap-4 p-4 md:grid-cols-2 md:gap-6 md:p-8">
        <GlassCard as="section" aria-labelledby="invoice-title" className="flex flex-col gap-3 md:gap-6">
          <div>
            <p className="text-sm text-fg-muted">{from ? `Invoice from ${from}` : "Invoice"}</p>
            <h1 id="invoice-title" className="text-2xl font-bold break-words">
              {title}
            </h1>
            {description && <p className="break-words text-fg-muted">{description}</p>}
          </div>
          {amounts && (
            <dl className="flex flex-col gap-2 border-y border-line py-3 text-sm md:py-4">
              <div className="flex justify-between gap-4">
                <dt className="text-fg-muted">To the freelancer</dt>
                <dd className="tabular-nums">{usdc(amounts.mainUnits)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-tax">To the tax wallet</dt>
                <dd className="tabular-nums text-tax">{usdc(amounts.taxUnits)}</dd>
              </div>
            </dl>
          )}
          <div className="flex items-end justify-between gap-4">
            <span className="text-fg-muted">Total</span>
            <span className="text-3xl font-bold tabular-nums">{formatUnits(eurCents, 2)} EUR</span>
          </div>
          {amounts && (
            <div className="rounded-button border border-line bg-control p-4">
              <p className="text-sm text-fg-muted">
                Amount in USDC
                {/* The rate must always be labelled: phones show it here instead of the header. */}
                {simulatedRate && <span className="sm:hidden"> · simulated rate</span>}
              </p>
              <p className="text-2xl font-bold text-accent tabular-nums">{usdc(amounts.totalUnits)}</p>
            </div>
          )}
        </GlassCard>

        <GlassCard as="section" aria-label="Payment" className="flex flex-col items-center gap-4 text-center max-md:has-data-paid:-order-1">
          {children}
        </GlassCard>
      </main>
    </div>
  );
}
