"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useReducedMotion } from "motion/react";
import { useEffect } from "react";

/** Smooth scrolling while the landing page is open. Off with reduced motion. */
export function SmoothScroll() {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    // "anchors" also smooths the clicks on the menu links; "autoRaf" runs the animation loop.
    const lenis = new Lenis({ autoRaf: true, anchors: true });
    return () => lenis.destroy();
  }, [reduced]);

  return null;
}
