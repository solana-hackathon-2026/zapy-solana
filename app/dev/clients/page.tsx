import Link from "next/link";
import { notFound } from "next/navigation";
import { ClientList } from "@/app/(freelancer)/clients/client-list";
import Loading from "@/app/(freelancer)/clients/loading";
import { ClientForm } from "@/app/(freelancer)/clients/new/client-form";
import { countryOptions, languageOptions } from "@/lib/clients/options";
import type { Client } from "@/lib/clients/schema";
import { checkClientAction } from "./actions";
import { ErrorPreview } from "./error-preview";

const VIEWS = ["list", "empty", "new", "loading", "error"] as const;

const empty = { legalName: null, address: null, vatId: null, email: null, phone: null, website: null, createdAt: "" };

const SAMPLE: Client[] = [
  { ...empty, id: "1", name: "Acme Studio", legalName: "Acme Studio S.L.", country: "ES", language: "es", email: "billing@acme.example" },
  { ...empty, id: "2", name: "Nordlicht", country: "DE", language: "de" },
  { ...empty, id: "3", name: "A client with a very long name to check how the table wraps it", country: "DO", language: "en", email: "accounts.payable@long-domain.example" },
];

/** The client screens with sample data, to try them without signing in. Development only. */
export default async function ClientsPreviewPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "list" } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4">
      <p className="font-bold">Clients preview (nothing is saved)</p>
      <nav aria-label="Preview views" className="flex flex-wrap gap-3">
        {VIEWS.map((name) => (
          <Link key={name} href={`/dev/clients?view=${name}`} className="inline-flex min-h-touch items-center underline">
            {name}
          </Link>
        ))}
      </nav>
      {view === "list" && <ClientList clients={SAMPLE} newHref="/dev/clients?view=new" />}
      {view === "empty" && <ClientList clients={[]} newHref="/dev/clients?view=new" />}
      {view === "new" && (
        <ClientForm
          countries={countryOptions()}
          languages={languageOptions()}
          create={checkClientAction}
          doneHref="/dev/clients?view=list"
        />
      )}
      {view === "loading" && <Loading />}
      {view === "error" && <ErrorPreview />}
    </main>
  );
}
