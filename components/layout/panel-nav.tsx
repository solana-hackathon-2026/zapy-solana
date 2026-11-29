"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cx } from "@/lib/ui/cx";
import { UNNAMED_TITLE, type PanelUser } from "@/lib/ui/panel-user";
import { NavIcon } from "./nav-icon";
import { ThemeLogo } from "./theme-logo";
import { demoNavItems, isActivePath, navItems } from "./nav-items";
import { UserAvatar } from "./user-avatar";

// With a mouse or trackpad the sidebar is an icon rail that opens while the pointer is over it.
// Touch screens have no hover, so there it simply stays open.
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
function subscribe(listener: () => void) {
  const query = window.matchMedia(HOVER_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
const canHover = () => window.matchMedia(HOVER_QUERY).matches;

/** Short pause before folding, so a quick slip of the pointer does not close it. */
const CLOSE_DELAY_MS = 180;

/**
 * Fixed glass navigation: bottom tab bar on phones, a floating sidebar from `md` up.
 * On a computer it is a narrow rail that slides open over the page on hover or keyboard focus,
 * and folds again when the pointer leaves. The page always leaves room for the rail only
 * (--nav-width in globals.css), so nothing jumps when it opens.
 * With `demo` every section link stays inside the public demo.
 */
export function PanelNav({ user, demo = false }: { user: PanelUser; demo?: boolean }) {
  const items = demo ? demoNavItems : navItems;
  const title = user.name ?? UNNAMED_TITLE;
  const pathname = usePathname();
  const hoverDevice = useSyncExternalStore(subscribe, canHover, () => true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The item that was just clicked plays a short light sweep.
  const [flash, setFlash] = useState<string | null>(null);

  const open = !hoverDevice || hovered || focused;
  const rail = !open;

  useEffect(() => () => clearTimeout(closeTimer.current ?? undefined), []);

  function enter() {
    clearTimeout(closeTimer.current ?? undefined);
    setHovered(true);
  }
  function leave() {
    clearTimeout(closeTimer.current ?? undefined);
    closeTimer.current = setTimeout(() => setHovered(false), CLOSE_DELAY_MS);
  }

  return (
    <nav
      aria-label="Main"
      onPointerEnter={(e) => e.pointerType === "mouse" && enter()}
      onPointerLeave={(e) => e.pointerType === "mouse" && leave()}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      className={cx(
        "glass fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+var(--spacing)*2)] z-20 rounded-card p-1",
        // Wide screens: a floating panel as tall as its content, not the whole window.
        "md:top-4 md:right-auto md:bottom-auto md:left-4 md:flex md:max-h-[calc(100dvh-2rem)] md:flex-col md:overflow-x-hidden md:overflow-y-auto md:p-3",
        "md:transition-[width,box-shadow] md:duration-200 md:ease-out",
        rail ? "md:w-(--nav-rail)" : "md:w-(--spacing-sidebar)",
        // Opened over the page: nearly solid, so the page text behind does not show through.
        open && hoverDevice && "md:bg-(--surface-solid)! md:shadow-[0_24px_60px_-20px_var(--glass-shadow)]",
      )}
    >
      {/* Team logo. Signed in, it goes to the panel's Home; in the public demo, to the landing page. */}
      <Link
        href={demo ? "/" : "/dashboard"}
        aria-label={demo ? "Zapy home page" : "Zapy dashboard"}
        className={cx("hidden h-12 items-center rounded-button px-3 pb-2 md:flex", rail && "md:justify-center md:px-0")}
      >
        <ThemeLogo compact={rail} />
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
                title={rail ? item.label : undefined}
                onClick={() => setFlash(item.href)}
                onAnimationEnd={() => setFlash(null)}
                className={cx(
                  "nav-shimmer flex min-h-14 flex-col items-center justify-center gap-1 rounded-button border text-xs",
                  "md:min-h-touch md:flex-row md:gap-3 md:px-3 md:text-sm",
                  // Crisp hover: a solid outline and tint that switch instantly, no fade or blur.
                  "transition-none hover:border-control-line",
                  rail ? "md:justify-center" : "md:justify-start",
                  // The active item changes border, background and weight, not only color.
                  active ? "glass-raised font-bold" : "border-transparent font-medium hover:bg-hover",
                  active && (tax ? "border-tax hover:border-tax" : "border-accent hover:border-accent"),
                  tax ? "text-tax" : active ? "text-fg" : "text-fg-muted hover:text-fg",
                  flash === item.href && "is-flashing",
                )}
              >
                <NavIcon name={item.icon} />
                <span className={cx("whitespace-nowrap", rail && "md:sr-only")}>{item.label}</span>
              </Link>
              {/* Sub pages: only in the open sidebar on wide screens. Phones get tabs on the page. */}
              {item.children && !rail && (
                <ul className="mt-1 ml-6 hidden flex-col gap-1 border-l border-line pl-3 md:flex">
                  {item.children.map((child) => {
                    const current = pathname === child.href;
                    return (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          aria-current={current ? "page" : undefined}
                          className={cx(
                            "flex min-h-touch items-center rounded-control border px-3 text-sm whitespace-nowrap",
                            "transition-none hover:border-control-line",
                            current
                              ? "border-transparent bg-hover font-semibold text-fg"
                              : "border-transparent text-fg-muted hover:bg-hover hover:text-fg",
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

      {/* Who is signed in, or the sample freelancer in the demo. */}
      <Link
        href={demo ? "/demo/settings" : "/settings"}
        title={rail ? title : undefined}
        className={cx(
          "mt-4 hidden min-h-touch items-center gap-3 rounded-button border border-transparent p-1.5 md:flex",
          "transition-none hover:border-control-line hover:bg-hover",
          rail && "justify-center",
        )}
      >
        <UserAvatar name={user.name} />
        <span className={cx("flex min-w-0 flex-col leading-tight", rail && "sr-only")}>
          <span className="truncate text-sm font-semibold">{title}</span>
          <span className="truncate text-xs text-fg-muted">{user.detail}</span>
        </span>
      </Link>
    </nav>
  );
}
