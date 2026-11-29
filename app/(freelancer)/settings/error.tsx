"use client";

import { useEffect } from "react";
import { Alert, Button } from "@/components/ui";

export default function SettingsError({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-start gap-4">
      <Alert tone="error" title="Settings could not be loaded" className="w-full">
        Check your connection and try again.
      </Alert>
      <Button onClick={() => retry()}>Try again</Button>
      {/* Leaving must work even when the data does not load. */}
      <form action="/api/auth/sign-out" method="post">
        <Button type="submit" variant="secondary">
          Sign out
        </Button>
      </form>
    </div>
  );
}
