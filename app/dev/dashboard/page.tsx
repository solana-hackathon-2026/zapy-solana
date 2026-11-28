import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeView } from "@/app/(freelancer)/dashboard/home-view";
import Loading from "@/app/(freelancer)/dashboard/loading";
import { summarize, type DashboardPayment } from "@/lib/dashboard/summary";
import { listInvoices } from "@/lib/invoices/sample";

const VIEWS = ["data", "no-payments", "empty", "error", "loading"] as const;

// The transactions are made up, so Explorer does not find them.
const PAYMENTS: DashboardPayment[] = [
  {
    signature: "sample-signature-2",
    status: "review",
    mainUnits: 200_000_000n,
    taxUnits: 50_000_000n,
    paidOn: "2026-11-27",
    invoiceId: "sample-2",
    invoiceNumber: "2026-002",
    clientName: "Example Studio",
  },
  {
    signature: "sample-signature-1",
    status: "confirmed",
    mainUnits: 1_086_360_000n,
    taxUnits: 271_590_000n,
    paidOn: "2026-10-30",
    invoiceId: "sample-1",
    invoiceNumber: "2026-001",
    clientName: "Example Studio",
  },
];

/** The panel's home screen with sample data, to try it without signing in. Development only. */
export default async function DashboardPreviewPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "data" } = await searchParams;
  const invoices = await listInvoices();
  const dashboard =
    view === "error"
      ? null
      : view === "empty"
        ? summarize([], [])
        : summarize(invoices, view === "no-payments" ? [] : PAYMENTS);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4">
      <p className="font-bold">Home preview (sample data; the links open the real panel)</p>
      <nav aria-label="Preview views" className="flex flex-wrap gap-3">
        {VIEWS.map((name) => (
          <Link key={name} href={`/dev/dashboard?view=${name}`} className="inline-flex min-h-touch items-center underline">
            {name}
          </Link>
        ))}
      </nav>
      {view === "loading" ? <Loading /> : <HomeView dashboard={dashboard} />}
    </main>
  );
}
