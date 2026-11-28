export type NavIconName = "home" | "invoices" | "clients" | "reminders" | "taxes" | "settings";

export type NavItem = {
  href: `/${string}`;
  label: string;
  icon: NavIconName;
  tone?: "tax";
};

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: "home" },
  { href: "/invoices", label: "Invoices", icon: "invoices" },
  { href: "/clients", label: "Clients", icon: "clients" },
  { href: "/reminders", label: "Voice", icon: "reminders" },
  { href: "/taxes", label: "Taxes", icon: "taxes", tone: "tax" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

/** A section stays active on its sub pages, e.g. /invoices/42. */
export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
