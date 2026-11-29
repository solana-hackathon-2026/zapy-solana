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
 * running to the top and bottom of the hero card. It glides towards the top-bar link you point at or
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
    // Inside the hero card, where its bottom-left coin used to be. The lines run from the card's
    // top edge to its bottom edge, behind the floating wallet cards (they come later in the hero).
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-28 hidden w-16 lg:block">
      <span className="absolute top-0 bottom-[calc(6rem+4.5rem)] left-1/2 w-px -translate-x-1/2 bg-linear-to-b from-white/25 to-white/60" />
      <span className="absolute top-[calc(100%-5.5rem)] bottom-0 left-1/2 w-px -translate-x-1/2 bg-linear-to-b from-white/60 to-white/25" />
      <motion.div className="absolute bottom-24 left-0" style={{ x, y }}>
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
