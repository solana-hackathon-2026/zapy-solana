// Pieces shared by the card illustrations.
import type { ReactNode } from "react";
import { BOLT_PATH } from "@/components/brand";

/** Shared canvas. The art scales to the space left under the card title. */
export function Canvas({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 300 320" className="size-full" fontFamily="var(--font-sans)">
      {children}
    </svg>
  );
}

/** The Zapy tile: a dark bolt on the brand gradient. `id` keeps each gradient unique. */
export function Mark({ id, x, y, size }: { id: string; x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 64})`}>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="var(--brand-from)" />
        <stop offset="1" stopColor="var(--brand-to)" />
      </linearGradient>
      <rect width="64" height="64" rx="18" fill={`url(#${id})`} />
      <path d={BOLT_PATH} className="fill-on-accent" transform="translate(9.6 9.6) scale(0.7)" />
    </g>
  );
}

/** A phone outline with a screen in the page color. */
export function Phone({ children }: { children: ReactNode }) {
  return (
    <g>
      <rect x="62" y="8" width="176" height="304" rx="30" className="fill-fg" />
      <rect x="69" y="15" width="162" height="290" rx="24" className="fill-bg" />
      <rect x="125" y="23" width="50" height="12" rx="6" className="fill-fg" />
      {children}
    </g>
  );
}
