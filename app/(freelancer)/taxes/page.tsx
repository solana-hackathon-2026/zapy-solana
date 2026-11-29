import { taxPaymentsForQuarter } from "@/lib/tax/data";
import { TaxFolder } from "./tax-folder";

// The signed-in freelancer's tax folder: only their own confirmed payments (lib/tax/data.ts).
export default function Page({ searchParams }: { searchParams: Promise<{ country?: string; quarter?: string }> }) {
  return <TaxFolder searchParams={searchParams} demo={false} load={(quarter) => taxPaymentsForQuarter(quarter)} />;
}
