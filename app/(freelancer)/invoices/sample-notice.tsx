import { Alert } from "@/components/ui";

export function SampleNotice() {
  return (
    <Alert tone="warning" title="Sample data">
      These invoices and clients are examples. Nothing is saved yet.
    </Alert>
  );
}
