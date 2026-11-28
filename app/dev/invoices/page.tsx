import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceDetail } from "@/app/(freelancer)/invoices/invoice-detail";
import { InvoiceList } from "@/app/(freelancer)/invoices/invoice-list";
import Loading from "@/app/(freelancer)/invoices/loading";
import { InvoiceForm } from "@/app/(freelancer)/invoices/new/invoice-form";
import { todayIso } from "@/lib/invoices/format";
import { getInvoice, listInvoices } from "@/lib/invoices/sample";
import { checkInvoiceAction } from "./actions";
import { ErrorPreview } from "./error-preview";

const VIEWS = ["list", "empty", "new", "no-clients", "detail", "loading", "error"] as const;

// Ids shaped like the database's, because the server's check requires it.
const CLIENTS = [
  { id: "00000000-0000-4000-8000-000000000001", name: "Example Studio" },
  { id: "00000000-0000-4000-8000-000000000002", name: "Sample Labs" },
];

const detailHref = (id: string) => `/dev/invoices?view=detail&id=${id}`;

/** The invoice screens with sample data, to try them without signing in. Development only. */
export default async function InvoicesPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; id?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "list", id = "sample-4" } = await searchParams;
  const invoices = await listInvoices();
  const invoice = view === "detail" ? await getInvoice(id) : null;

  const form = (clients: typeof CLIENTS) => (
    <InvoiceForm
      clients={clients}
      usedNumbers={invoices.map((item) => item.number)}
      create={checkInvoiceAction}
      detailPrefix={detailHref("")}
      newClientHref="/dev/clients?view=new"
    />
  );

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4">
      <p className="font-bold">Invoices preview (nothing is saved)</p>
      <nav aria-label="Preview views" className="flex flex-wrap gap-3">
        {VIEWS.map((name) => (
          <Link key={name} href={`/dev/invoices?view=${name}`} className="inline-flex min-h-touch items-center underline">
            {name}
          </Link>
        ))}
      </nav>
      {(view === "list" || view === "empty") && (
        <InvoiceList
          invoices={view === "list" ? invoices : []}
          today={todayIso()}
          newHref="/dev/invoices?view=new"
          detailHref={detailHref}
        />
      )}
      {view === "new" && form(CLIENTS)}
      {view === "no-clients" && form([])}
      {invoice && <InvoiceDetail invoice={invoice} listHref="/dev/invoices?view=list" />}
      {view === "loading" && <Loading />}
      {view === "error" && <ErrorPreview />}
    </main>
  );
}
