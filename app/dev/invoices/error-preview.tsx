"use client";

import InvoicesError from "@/app/(freelancer)/invoices/error";

export function ErrorPreview() {
  return <InvoicesError error={new Error("Sample error")} retry={() => {}} />;
}
