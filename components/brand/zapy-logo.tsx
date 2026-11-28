import type { ComponentPropsWithRef } from "react";
import { cx } from "@/lib/ui/cx";

/*
 * The Zapy brand, drawn in code so it stays sharp at any size and follows the theme colors.
 * The same shapes are saved as files in public/logo.svg (app logo) and public/icon.svg
 * (the icon wallets show during a Solana Pay payment).
 */

/** The lightning bolt, on a 64x64 grid. */
export const BOLT_PATH = "M36 8 16 36h13l-3 20 22-30H34z";

/** Just the bolt. It takes the current text color, Zapy pink by default. */
export function ZapyBolt({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={cx("size-7 shrink-0 text-brand-to", className)}>
      <path d={BOLT_PATH} fill="currentColor" />
    </svg>
  );
}

/** App-icon style: a dark bolt on a pink tile. Used in the middle of the payment QR code. */
export function ZapyMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-[28%]",
        "bg-linear-to-br from-brand-from to-brand-to text-[#07070c] shadow-lg",
        className,
      )}
    >
      <svg viewBox="0 0 64 64" className="size-[70%]">
        <path d={BOLT_PATH} fill="currentColor" />
      </svg>
    </span>
  );
}

export type ZapyLogoProps = ComponentPropsWithRef<"span"> & {
  /** Small text after the name, for example "Secure payment". */
  tagline?: string;
};

/** Bolt + "zapy" wordmark, as in the page header. Screen readers read "Zapy". */
export function ZapyLogo({ tagline, className, ...props }: ZapyLogoProps) {
  return (
    <span className={cx("inline-flex items-center gap-2", className)} {...props}>
      <ZapyBolt />
      <span className="text-2xl font-bold tracking-tight">
        <span className="sr-only">Zapy</span>
        <span aria-hidden="true">zapy</span>
      </span>
      {tagline && <span className="text-sm text-fg-muted">· {tagline}</span>}
    </span>
  );
}

/**
 * A chunky 3D-looking Zapy coin for hero areas: ridged pink rim, glossy face, raised bolt.
 * Pure CSS gradients, no image file. Decorative only.
 */
export function ZapyCoin({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "relative inline-flex size-28 shrink-0 items-center justify-center rounded-full",
        // Ridged edge: thin repeating stripes around the rim.
        "bg-[repeating-conic-gradient(from_0deg,#ff2e9a_0deg_6deg,#ff74c0_6deg_12deg)]",
        "shadow-[0_18px_40px_-12px_rgb(176_8_96/0.55),inset_0_-6px_10px_rgb(120_0_60/0.35)]",
        className,
      )}
    >
      {/* Face: glossy gradient with a light spot top-left. */}
      <span className="absolute inset-[9%] rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffd3ec,#ff74c0_45%,#ff2e9a_80%)] shadow-[inset_0_2px_3px_rgb(255_255_255/0.8),inset_0_-4px_8px_rgb(150_0_75/0.35)]" />
      <svg viewBox="0 0 64 64" className="relative size-[52%] drop-shadow-[0_2px_0_rgb(255_255_255/0.6)]">
        <path d={BOLT_PATH} fill="#1f1838" />
      </svg>
    </span>
  );
}
