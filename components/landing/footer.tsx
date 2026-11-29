import { ZapyLogo } from "@/components/brand";

// Only pages that exist.
const COLUMNS = [
  {
    title: "Try it",
    links: [
      { href: "/pay/demo", label: "Demo payment" },
      { href: "/demo", label: "Demo panel" },
      { href: "/login", label: "Log in" },
    ],
  },
  {
    title: "Panel (sign in)",
    links: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/invoices", label: "Invoices" },
      { href: "/reminders", label: "Reminders" },
    ],
  },
  {
    title: "On this page",
    links: [
      { href: "#payments", label: "Payments" },
      { href: "#taxes", label: "Taxes" },
      { href: "#panel", label: "Panel" },
    ],
  },
  {
    title: "Project",
    links: [{ href: "https://github.com/solana-hackathon-2026/zapy-solana", label: "Code on GitHub" }],
  },
];

export function Footer() {
  return (
    <footer className="mt-12 flex flex-col items-center gap-8 border-t border-line px-2 py-8 text-center">
      <div className="flex flex-col items-center gap-3">
        <ZapyLogo />
        <p className="rounded-full border border-line px-4 py-1 text-sm font-semibold">Powered by Solana</p>
      </div>
      <div className="grid w-full grid-cols-2 gap-6 md:grid-cols-4">
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-semibold text-fg-muted">{column.title}</h2>
            <ul className="mt-2 flex flex-col items-center">
              {column.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="inline-flex min-h-touch items-center hover:underline">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="flex flex-col gap-2 text-sm text-fg-muted">
        <p>Prototype on Solana devnet. Network fees apply, and converting USDC to euros has a cost.</p>
        <p>Zapy helps you set money aside. It does not file taxes or give tax advice.</p>
      </div>
    </footer>
  );
}
