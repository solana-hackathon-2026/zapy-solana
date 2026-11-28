"use client";

import { useSyncExternalStore } from "react";
import { cx } from "@/lib/ui/cx";
import { chooseTheme } from "@/lib/ui/theme";

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
const readLight = () => document.documentElement.dataset.theme === "light";

export type ThemeToggleProps = {
  /** Shows the text next to the icon, as in the sidebar. */
  showLabel?: boolean;
  className?: string;
};

/** Switches between light and dark. The icon and the text name the theme it switches to. */
export function ThemeToggle({ showLabel = false, className }: ThemeToggleProps) {
  // The server does not know the theme, so it renders the dark one's button.
  const light = useSyncExternalStore(subscribe, readLight, () => false);
  const label = light ? "Dark mode" : "Light mode";

  return (
    <button
      type="button"
      onClick={() => chooseTheme(light ? "dark" : "light")}
      title={label}
      className={cx(
        "inline-flex min-h-touch min-w-touch items-center gap-3 rounded-button text-sm font-medium text-fg-muted hover:bg-hover",
        showLabel ? "px-3" : "justify-center",
        className,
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
        className="size-6 shrink-0"
      >
        {light ? (
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" />
          </>
        )}
      </svg>
      <span className={cx(!showLabel && "sr-only")}>{label}</span>
    </button>
  );
}
