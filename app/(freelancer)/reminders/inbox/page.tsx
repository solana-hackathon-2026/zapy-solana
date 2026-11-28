import { PageHeader } from "@/components/layout";
import { Inbox } from "./inbox";

export default function Page() {
  return (
    <>
      <PageHeader
        title="Message inbox"
        description="Every voice message you sent, and what your clients said back, with a translation in your language."
      />
      <Inbox />
    </>
  );
}
