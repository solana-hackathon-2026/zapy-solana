"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { demoNavItems, navItems } from "@/components/layout/nav-items";
import { cx } from "@/lib/ui/cx";

const tabsOf = (items: typeof navItems) => items.find((item) => item.href.endsWith("/reminders"))?.children ?? [];
const TABS = tabsOf(navItems);
const DEMO_TABS = tabsOf(demoNavItems);

/** "New message" and "Message inbox", as a small glass switch at the top of the reminders pages. */
export function ReminderTabs() {
  const pathname = usePathname();
  const tabs = pathname.startsWith("/demo") ? DEMO_TABS : TABS;
  return (
    <nav aria-label="Reminders" className="glass relative flex w-fit gap-1 rounded-full p-1">
      {tabs.map((tab) => {
        const current = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={current ? "page" : undefined}
            className={cx(
              "flex min-h-touch items-center rounded-full px-4 text-sm transition",
              current ? "glass-raised font-semibold text-fg" : "font-medium text-fg-muted hover:bg-hover",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
