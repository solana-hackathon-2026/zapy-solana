"use client";

import { motion, useReducedMotion, useSpring } from "motion/react";
import { useEffect } from "react";
import { BOLT_PATH } from "@/components/brand";

// Where the bolt leans for each top-bar link, in the order of the menu: left, up, right, down.
const NUDGES = [
  { x: -18, y: 0 },
  { x: 0, y: -18 },
  { x: 18, y: 0 },
  { x: 0, y: 18 },
];

/**
 * A small Zapy bolt on the left of the landing page, cut out of the background, with thin lines
 * running to the top and bottom of the page. It glides towards the top-bar link you point at or
 * click. Decorative only, and still when reduced motion is on.
 */
export function SideBolt() {
  const reduced = useReducedMotion() ?? false;
  const x = useSpring(0, { stiffness: 120, damping: 14 });
  const y = useSpring(0, { stiffness: 120, damping: 14 });

  useEffect(() => {
    if (reduced) return;
    const links = () => [...document.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Main"] a')];
    function lean(event: Event) {
      const index = links().indexOf((event.target as Element).closest("a") as HTMLAnchorElement);
      if (index < 0) return;
      const nudge = NUDGES[index % NUDGES.length];
      x.set(nudge.x);
      y.set(nudge.y);
    }
    function rest(event: Event) {
      if ((event.target as Element).closest('nav[aria-label="Main"]')) {
        x.set(0);
        y.set(0);
      }
    }
    document.addEventListener("pointerover", lean);
    document.addEventListener("focusin", lean);
    document.addEventListener("click", lean);
    document.addEventListener("pointerout", rest);
    return () => {
      document.removeEventListener("pointerover", lean);
      document.removeEventListener("focusin", lean);
      document.removeEventListener("click", lean);
      document.removeEventListener("pointerout", rest);
    };
  }, [reduced, x, y]);

  return (
    // Where the hero's bottom-left coin used to be; the lines run the full height of the page.
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-34 z-10 hidden w-16 lg:block">
      <span className="absolute top-0 left-1/2 h-[39rem] w-px -translate-x-1/2 bg-linear-to-b from-transparent via-[var(--glass-rim-low)] to-[var(--glass-rim-low)]" />
      <span className="absolute top-[45rem] bottom-0 left-1/2 w-px -translate-x-1/2 bg-linear-to-b from-[var(--glass-rim-low)] via-[var(--glass-rim-low)] to-transparent" />
      <motion.div className="absolute top-[40rem] left-0" style={{ x, y }}>
        <svg viewBox="0 0 64 64" className="side-bolt-mark size-16 overflow-visible">
          <defs>
            <linearGradient id="side-bolt-gloss" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="white" stopOpacity="0.45" />
              <stop offset="0.45" stopColor="white" stopOpacity="0.06" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Dark like the page, so it looks cut out of it; a glassy sheen and rim on top. */}
          <path d={BOLT_PATH} fill="var(--bg)" stroke="var(--glass-rim-low)" strokeWidth="1" strokeLinejoin="round" />
          <path d={BOLT_PATH} fill="url(#side-bolt-gloss)" />
        </svg>
      </motion.div>
    </div>
  );
}
