// Example payments for the tax folder until real paid invoices (#8) are stored.
// Every amount goes through the same integer split as the Solana Pay transaction.
import { eurCentsToUsdcUnits, splitPayment } from "../money";
import type { TaxRow } from "./csv";

export const DEMO_TAX_PERCENT = 20;
const DEMO_RATE_E8 = 110_000_000n; // 1 EUR = 1.10 USDC, the same fixed demo rate as /pay/demo

const PAYMENTS = [
  { paidAt: "2026-11-27", invoice: "INV-2026-014", client: "Lumen Studio", country: "ES", eurCents: 120_000n },
  { paidAt: "2026-11-21", invoice: "INV-2026-013", client: "Nordlicht GmbH", country: "DE", eurCents: 85_000n },
  { paidAt: "2026-11-12", invoice: "INV-2026-012", client: "Café Rosa", country: "PT", eurCents: 32_550n },
  { paidAt: "2026-11-03", invoice: "INV-2026-011", client: "Atelier Mistral", country: "FR", eurCents: 210_000n },
  { paidAt: "2026-10-24", invoice: "INV-2026-010", client: "Lumen Studio", country: "ES", eurCents: 64_000n },
  { paidAt: "2026-09-30", invoice: "INV-2026-009", client: "Nordlicht GmbH", country: "DE", eurCents: 150_000n },
  { paidAt: "2026-08-14", invoice: "INV-2026-008", client: "Café Rosa", country: "PT", eurCents: 48_000n },
  { paidAt: "2026-07-02", invoice: "INV-2026-007", client: "Atelier Mistral", country: "FR", eurCents: 95_000n },
] as const;

export type TaxPayment = TaxRow & { invoice: string; taxUnits: bigint; mainUnits: bigint };

export function demoTaxPayments(taxPercent = DEMO_TAX_PERCENT): TaxPayment[] {
  return PAYMENTS.map((payment, index) => {
    const usdcUnits = eurCentsToUsdcUnits(payment.eurCents, DEMO_RATE_E8);
    const { taxUnits, mainUnits } = splitPayment(usdcUnits, taxPercent);
    return {
      ...payment,
      rateE8: DEMO_RATE_E8,
      usdcUnits,
      taxUnits,
      mainUnits,
      signature: `demo-signature-${PAYMENTS.length - index}`,
    };
  });
}

export function taxTotals(payments: TaxPayment[]) {
  return payments.reduce(
    (sum, p) => ({ received: sum.received + p.usdcUnits, tax: sum.tax + p.taxUnits, kept: sum.kept + p.mainUnits }),
    { received: 0n, tax: 0n, kept: 0n },
  );
}
