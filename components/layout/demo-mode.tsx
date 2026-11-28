"use client";

import Link from "next/link";
import { createContext, useContext, type ReactNode } from "react";

const DemoMode = createContext(false);

/** Marks every page below it as the public demo (app/demo/layout.tsx). */
export function DemoModeProvider({ children }: { children: ReactNode }) {
  return <DemoMode.Provider value>{children}</DemoMode.Provider>;
}

/** A small "Demo · sample data" box with a Log in link, shown in the page title bar on demo pages. */
export function DemoChip() {
  if (!useContext(DemoMode)) return null;
  return (
    <span
      role="note"
      className="inline-flex items-center gap-2 rounded-full border border-line bg-control py-1 pr-1 pl-3 text-xs"
    >
      <span className="text-fg-muted">
        <strong className="font-semibold text-accent">Demo</strong> · sample data
      </span>
      <Link
        href="/login"
        className="inline-flex min-h-8 items-center rounded-full bg-linear-to-br from-accent-from to-accent-to px-3 font-semibold text-on-accent"
      >
        Log in
      </Link>
    </span>
  );
}
