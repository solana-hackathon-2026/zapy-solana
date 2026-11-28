"use client";

import { useState, useSyncExternalStore } from "react";
import { ZapyCoin } from "@/components/brand";
import { cx } from "@/lib/ui/cx";
import { HeroScene } from "./hero-scene";

// Folded or open, kept in this browser and shared by the hero and the coin in the HOME pill.
const KEY = "zapy:hero-folded";
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function readFolded() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
function writeFolded(value: boolean) {
  try {
    localStorage.setItem(KEY, value ? "1" : "0");
  } catch {}
  listeners.forEach((listener) => listener());
}
const useFolded = () => useSyncExternalStore(subscribe, readFolded, () => false);

/**
 * The "Get paid in seconds" banner. Folding it hides the whole card; only the coin stays, flying up
 * into the HOME pill (see HeroCoin), where a click opens the card again.
 */
export function Hero({ received, tax }: { received: string; tax: string }) {
  const folded = useFolded();
  const [leaving, setLeaving] = useState(false);
  if (folded) return null;

  function fold() {
    setLeaving(true);
    // Let the card shrink away before it is removed.
    setTimeout(() => {
      setLeaving(false);
      writeFolded(true);
    }, 320);
  }

  return (
    <section
      aria-labelledby="hero-title"
      className={cx("glass relative overflow-hidden rounded-card", leaving ? "hero-out" : "hero-in")}
    >
      {leaving && <span aria-hidden="true" className="hero-surge" />}
      <button
        type="button"
        onClick={fold}
        aria-expanded="true"
        aria-controls="hero-body"
        className="absolute top-3 right-2 z-10 grid size-touch cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-hover hover:text-fg"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
          <path d="M6 15l6-6 6 6" />
        </svg>
        <span className="sr-only">Fold the banner into the coin</span>
      </button>
      <div id="hero-body" className="grid gap-2 p-4 pr-14 md:grid-cols-2 md:p-5 md:pr-14">
        <div className="flex flex-col justify-center gap-1">
          <h2 id="hero-title" className="text-3xl font-bold">
            Get paid in seconds
          </h2>
          <p className="max-w-sm text-fg-muted">
            Send a link, your client pays in USDC on Solana, and your tax share is set aside in the same payment.
          </p>
        </div>
        <HeroScene received={received} tax={tax} />
      </div>
    </section>
  );
}

/** The coin that sits in the HOME pill while the banner is folded. A click opens the banner again. */
export function HeroCoin() {
  const folded = useFolded();
  if (!folded) return null;
  return (
    <button
      type="button"
      onClick={() => writeFolded(false)}
      aria-expanded="false"
      aria-controls="hero-body"
      title="Open “Get paid in seconds”"
      className="coin-fly-in cursor-pointer rounded-full transition-transform hover:scale-110"
    >
      <ZapyCoin className="size-10" />
      <span className="sr-only">Open the “Get paid in seconds” banner</span>
    </button>
  );
}
