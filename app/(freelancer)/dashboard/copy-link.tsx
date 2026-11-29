"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

/** Read-only payment link with a Copy button. */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the link stays selectable in the field.
    }
  }

  return (
    <div className="flex w-full flex-col gap-2 sm:flex-row">
      <input
        readOnly
        value={url}
        aria-label="Payment link"
        onFocus={(e) => e.target.select()}
        className="min-h-touch min-w-0 flex-1 rounded-control border border-control-line bg-control px-3 text-sm"
      />
      <Button variant="secondary" onClick={copy} aria-live="polite">
        {copied ? "Copied" : "Copy link"}
      </Button>
    </div>
  );
}
