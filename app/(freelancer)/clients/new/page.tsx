import { PageHeader } from "@/components/layout";
import { ButtonLink } from "@/components/ui";
import { countryOptions, languageOptions } from "@/lib/clients/options";
import { createClientAction } from "../actions";
import { ClientForm } from "./client-form";

export default function Page() {
  return (
    <>
      <PageHeader
        title="New client"
        actions={
          <ButtonLink href="/clients" variant="secondary">
            Cancel
          </ButtonLink>
        }
      />
      <ClientForm
        countries={countryOptions()}
        languages={languageOptions()}
        create={createClientAction}
        doneHref="/clients"
      />
    </>
  );
}
