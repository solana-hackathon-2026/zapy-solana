"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/ui/cx";
import { NavIcon } from "./nav-icon";
import { isActivePath, navItems } from "./nav-items";

/** Fixed glass navigation: bottom tab bar on phones, sidebar from `md` up. */
export function PanelNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className={cx(
        "glass fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+var(--spacing)*2)] z-10 rounded-card p-1",
        "md:inset-y-4 md:right-auto md:left-4 md:w-sidebar md:p-3",
      )}
    >
      <p aria-hidden="true" className="hidden px-3 pt-2 pb-4 text-2xl font-bold md:block">
        Zapy
      </p>
      <ul className="flex md:flex-col md:gap-1">
        {navItems.map((item) => {
          const active = isActivePath(pathname, item.href);
          const tax = item.tone === "tax";
          return (
            <li key={item.href} className="min-w-0 flex-1 md:flex-none">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-button border text-xs",
                  "md:min-h-touch md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm",
                  // The active item changes border, background and weight, not only color.
                  active ? "bg-hover font-bold" : "border-transparent font-medium hover:bg-hover",
                  active && (tax ? "border-tax" : "border-accent"),
                  tax ? "text-tax" : active ? "text-fg" : "text-fg-muted",
                )}
              >
                <NavIcon name={item.icon} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
