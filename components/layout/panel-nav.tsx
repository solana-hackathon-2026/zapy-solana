"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ZapyBolt, ZapyLogo } from "@/components/brand";
import { cx } from "@/lib/ui/cx";
import { NavIcon } from "./nav-icon";
import { demoNavItems, isActivePath, navItems } from "./nav-items";

const STORAGE_KEY = "zapy:nav-collapsed";

// The collapsed choice, kept in this browser (falls back to memory if storage is blocked).
const listeners = new Set<() => void>();
let memory = false;
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function readCollapsed() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === null ? memory : stored === "1";
  } catch {
    return memory;
  }
}
function writeCollapsed(value: boolean) {
  memory = value;
  try {
    localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  } catch {}
  listeners.forEach((listener) => listener());
}

/**
 * Fixed glass navigation: bottom tab bar on phones, sidebar from `md` up.
 * On wide screens the sidebar can shrink to an icon rail. Its width lives in the
 * CSS variable --nav-width (see globals.css), so the page content moves with it.
 * With `demo` every link stays inside the public demo.
 */
export function PanelNav({ demo = false }: { demo?: boolean }) {
  const items = demo ? demoNavItems : navItems;
  const pathname = usePathname();
  // The server always renders the full sidebar; the browser then applies the saved choice.
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  // The item that was just clicked plays a short light sweep.
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.nav = collapsed ? "collapsed" : "open";
  }, [collapsed]);

  return (
    <nav
      aria-label="Main"
      className={cx(
        "glass fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+var(--spacing)*2)] z-10 rounded-card p-1",
        "md:inset-y-4 md:right-auto md:left-4 md:flex md:w-(--nav-width) md:flex-col md:p-3",
        "md:transition-[width] md:duration-300",
      )}
    >
      {/* Team logo, drawn in components/brand/zapy-logo.tsx. */}
      <Link
        href="/"
        className={cx("hidden rounded-button px-3 pt-2 pb-4 md:flex", collapsed && "md:justify-center md:px-0")}
      >
        {collapsed ? <ZapyBolt className="size-8" /> : <ZapyLogo />}
        {collapsed && <span className="sr-only">Zapy home</span>}
      </Link>
      <ul className="flex md:flex-col md:gap-1">
        {items.map((item) => {
          const active = isActivePath(pathname, item.href);
          const tax = item.tone === "tax";
          return (
            <li key={item.href} className="min-w-0 flex-1 md:flex-none">
              <Link
                href={item.href}
                // With sub pages, the sub link marks the exact page.
                aria-current={active ? (item.children ? "true" : "page") : undefined}
                title={collapsed ? item.label : undefined}
                onClick={() => setFlash(item.href)}
                onAnimationEnd={() => setFlash(null)}
                className={cx(
                  "nav-shimmer flex min-h-14 flex-col items-center justify-center gap-1 rounded-button border text-xs",
                  "md:min-h-touch md:flex-row md:gap-3 md:px-3 md:text-sm",
                  collapsed ? "md:justify-center" : "md:justify-start",
                  // The active item changes border, background and weight, not only color.
                  active ? "glass-raised font-bold" : "border-transparent font-medium hover:bg-hover",
                  active && (tax ? "border-tax" : "border-accent"),
                  tax ? "text-tax" : active ? "text-fg" : "text-fg-muted",
                  flash === item.href && "is-flashing",
                )}
              >
                <NavIcon name={item.icon} />
                <span className={cx(collapsed && "md:sr-only")}>{item.label}</span>
              </Link>
              {/* Sub pages: wide screens with the full sidebar only. Phones get tabs on the page. */}
              {item.children && !collapsed && (
                <ul className="mt-1 ml-6 hidden flex-col gap-1 border-l border-line pl-3 md:flex">
                  {item.children.map((child) => {
                    const current = pathname === child.href;
                    return (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          aria-current={current ? "page" : undefined}
                          className={cx(
                            "flex min-h-touch items-center rounded-control px-3 text-sm",
                            current ? "bg-hover font-semibold text-fg" : "text-fg-muted hover:bg-hover",
                          )}
                        >
                          {child.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => writeCollapsed(!collapsed)}
        aria-expanded={!collapsed}
        className={cx(
          "mt-auto hidden min-h-touch items-center gap-3 rounded-button px-3 text-sm font-medium text-fg-muted hover:bg-hover md:flex",
          collapsed && "justify-center",
        )}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cx("size-6 shrink-0 transition-transform", collapsed && "rotate-180")}
        >
          <path d="M15 6l-6 6 6 6" />
        </svg>
        <span className={cx(collapsed && "sr-only")}>{collapsed ? "Expand menu" : "Collapse menu"}</span>
      </button>
    </nav>
  );
}
