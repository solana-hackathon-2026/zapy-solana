export type NavIconName = "home" | "invoices" | "clients" | "reminders" | "taxes" | "settings";

export type NavItem = {
  href: `/${string}`;
  label: string;
  icon: NavIconName;
  tone?: "tax";
  /** Sub pages, shown under the item in the sidebar and as tabs on the page. */
  children?: NavSubItem[];
};

export type NavSubItem = { href: `/${string}`; label: string };

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: "home" },
  { href: "/invoices", label: "Invoices", icon: "invoices" },
  { href: "/clients", label: "Clients", icon: "clients" },
  {
    href: "/reminders",
    label: "Reminders",
    icon: "reminders",
    children: [
      { href: "/reminders", label: "New message" },
      { href: "/reminders/inbox", label: "Message inbox" },
    ],
  },
  { href: "/taxes", label: "Taxes", icon: "taxes", tone: "tax" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

/**
 * The same sections for the public demo, under /demo. It has no sub pages: creating a
 * message needs a session, so Reminders shows the sample inbox only.
 */
export const demoNavItems: NavItem[] = navItems.map(({ href, label, icon, tone }) => ({
  href: `/demo${href}`,
  label,
  icon,
  tone,
}));

/** A section stays active on its sub pages, e.g. /invoices/42. */
export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
