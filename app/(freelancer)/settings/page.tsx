import { PageHeader } from "@/components/layout";
import { Button, EmptyState } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" />
      <EmptyState title="Not built yet" description="Your wallets and tax share will appear here." />
      <form action="/api/auth/sign-out" method="post">
        <Button type="submit" variant="secondary">
          Sign out
        </Button>
      </form>
    </>
  );
}
