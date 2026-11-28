import Link from "next/link";
import { ZapyLogo } from "@/components/brand";
import { PillLink } from "./pill-link";

const LINKS = [
  { href: "#payments", label: "Payments" },
  { href: "#taxes", label: "Taxes" },
  { href: "#panel", label: "Panel" },
];

/** Fixed at the top: logo, menu in a pill (from tablets up), log in and the main button. */
export function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 p-3 md:px-6">
      <Link href="/" className="glass relative inline-flex min-h-touch items-center rounded-full px-4">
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
      <div className="flex gap-2">
        <PillLink href="/login" variant="secondary" className="px-4!">
          Log in
        </PillLink>
        <PillLink href="/pay/demo" className="px-4!">
          Try the demo
        </PillLink>
      </div>
    </header>
  );
}
