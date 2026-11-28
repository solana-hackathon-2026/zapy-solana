import { PageHeader } from "@/components/layout";
import { ButtonLink, EmptyState } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Taxes" />
      <EmptyState
        tone="tax"
        title="Not built yet"
        description="The tax folder will gather what was set aside. It will need you to sign in."
        action={<ButtonLink href="/login">Log in</ButtonLink>}
      />
    </>
  );
}
