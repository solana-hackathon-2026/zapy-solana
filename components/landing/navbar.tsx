import Link from "next/link";
import { ZapyLogo } from "@/components/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { PillLink } from "./pill-link";

const LINKS = [
  { href: "#payments", label: "Payments" },
  { href: "#taxes", label: "Taxes" },
  { href: "#panel", label: "Panel" },
  { href: "/demo", label: "Demo panel" },
];

/** Fixed at the top: logo, menu in a pill (from tablets up), theme button, log in and the demo. */
export function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 p-3 md:px-6">
      <Link href="/" className="glass relative inline-flex min-h-touch items-center rounded-full px-2 sm:px-3 md:px-4">
        <ZapyLogo />
      </Link>
      <nav aria-label="Main" className="glass relative hidden gap-1 rounded-full p-1 md:flex">
        {LINKS.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            className="inline-flex min-h-touch items-center rounded-full px-4 text-sm font-semibold transition hover:bg-hover active:scale-[0.97]"
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="flex gap-1 sm:gap-2">
        <div className="glass relative flex rounded-full">
          <ThemeToggle className="rounded-full!" />
        </div>
        <PillLink href="/login" variant="secondary" className="whitespace-nowrap px-2.5! sm:px-4!">
          Log in
        </PillLink>
        <PillLink href="/pay/demo" className="whitespace-nowrap px-2.5! sm:px-4!">
          {/* Shorter on phones, so the four controls fit. */}
          <span>
            <span className="hidden sm:inline">Try the </span>
            <span className="capitalize sm:normal-case">demo</span>
          </span>
        </PillLink>
      </div>
    </header>
  );
}
