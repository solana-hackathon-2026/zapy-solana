// The same screen as the panel, with sample payments only: no session, no database.
import { TaxFolder } from "@/app/(freelancer)/taxes/tax-folder";
import { demoTaxPayments } from "@/lib/tax/demo";
import { inQuarter } from "@/lib/tax/quarter";

// The sample payments are from the second half of 2026, so the demo opens on Q4 2026.
const DEMO_NOW = new Date("2026-11-28T12:00:00Z");

export default function Page({ searchParams }: { searchParams: Promise<{ country?: string; quarter?: string }> }) {
  return (
    <TaxFolder
      searchParams={searchParams}
      demo
      now={DEMO_NOW}
      load={async (quarter, taxPercent) => demoTaxPayments(taxPercent).filter((p) => inQuarter(p.paidAt, quarter))}
    />
  );
}
