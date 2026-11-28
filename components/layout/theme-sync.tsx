"use client";

import { useEffect, useLayoutEffect } from "react";
import { applyTheme, LIGHT_QUERY } from "@/lib/ui/theme";

/** Keeps <html data-theme> right after the first paint. Renders nothing. */
export function ThemeSync() {
  // React's development remount clears the attribute the head script set.
  useLayoutEffect(applyTheme, []);

  useEffect(() => {
    // Follows the system while nothing is chosen, and a choice made in another tab.
    const system = matchMedia(LIGHT_QUERY);
    system.addEventListener("change", applyTheme);
    window.addEventListener("storage", applyTheme);
    return () => {
      system.removeEventListener("change", applyTheme);
      window.removeEventListener("storage", applyTheme);
    };
  }, []);

  return null;
}
