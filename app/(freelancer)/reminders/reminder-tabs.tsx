"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/components/layout";
import { cx } from "@/lib/ui/cx";

const TABS = navItems.find((item) => item.href === "/reminders")?.children ?? [];

/** "New message" and "Message inbox", as a small glass switch at the top of the reminders pages. */
export function ReminderTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Reminders" className="glass relative flex w-fit gap-1 rounded-full p-1">
      {TABS.map((tab) => {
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
