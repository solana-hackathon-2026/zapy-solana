"use client";

import ClientsError from "@/app/(freelancer)/clients/error";

export function ErrorPreview() {
  return <ClientsError error={new Error("Sample error")} retry={() => {}} />;
}
