"use client";

import { useEffect } from "react";
import { ZapyLogo } from "@/components/brand";
import { Alert, Button } from "@/components/ui";

export default function PayError({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-start gap-4 p-6">
      <ZapyLogo tagline="Secure payment" />
      <Alert tone="error" title="This payment could not be loaded" className="w-full">
        Nothing was charged. Check your connection and try again.
      </Alert>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
