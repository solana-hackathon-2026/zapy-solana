import { Inbox } from "@/app/(freelancer)/reminders/inbox/inbox";
import { PageHeader } from "@/components/layout";

export default function Page() {
  return (
    <>
      <PageHeader
        title="Message inbox"
        description="Sample voice messages and replies. Sign in to create a new message."
      />
      <Inbox canWrite={false} />
    </>
  );
}
