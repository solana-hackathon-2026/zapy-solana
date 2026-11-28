// The public demo of the panel: anyone can look around, with fixed sample data. It must never
// read a session or the database, nor send or generate anything (tests/demo-panel.test.ts).
import type { Metadata } from "next";
import Link from "next/link";
import { ZapyLogo } from "@/components/brand";
import { DemoModeProvider, PanelNav, ThemeToggle, UserAvatar } from "@/components/layout";
import { buttonStyles } from "@/components/ui";
import { DEMO_PANEL_USER } from "@/lib/demo/user";

export const metadata: Metadata = { title: "Demo panel - Zapy" };

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className={buttonStyles({
          // Off screen until it receives keyboard focus.
          className: "fixed top-2 left-2 z-20 -translate-y-24 focus:translate-y-0",
        })}
      >
        Skip to content
      </a>
      {/* Phones: the logo sits in a small glass bar at the top (the sidebar shows it from md up). */}
      <header className="glass sticky top-2 z-10 mx-2 mt-2 flex items-center justify-between rounded-card px-4 py-2 md:hidden">
        <Link href="/" className="inline-flex min-h-touch items-center rounded-button">
          <ZapyLogo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <UserAvatar name={DEMO_PANEL_USER.name} small />
        </div>
      </header>
      <PanelNav user={DEMO_PANEL_USER} demo />
      <div className="pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing)*4)] md:pb-0 md:pl-[calc(var(--nav-width)+var(--spacing)*4)]">
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 outline-none md:p-8"
        >
          {/* Wide screens: top right. Phones have it in the logo bar above. */}
          <div className="-mb-4 hidden justify-end md:flex">
            <ThemeToggle />
          </div>
          {/* The title bar of each page shows a small "Demo · sample data" box with Log in. */}
          <DemoModeProvider>{children}</DemoModeProvider>
        </main>
      </div>
    </>
  );
}
