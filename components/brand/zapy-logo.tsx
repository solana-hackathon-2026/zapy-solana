import type { ComponentPropsWithRef } from "react";
import { cx, unless } from "@/lib/ui/cx";

/*
 * The Zapy brand, drawn in code so it stays sharp at any size and follows the theme colors.
 * The same shapes are saved as files in public/logo.svg (app logo) and public/icon.svg
 * (the icon wallets show during a Solana Pay payment).
 */

/** The lightning bolt, on a 64x64 grid. */
export const BOLT_PATH = "M36 8 16 36h13l-3 20 22-30H34z";

/** Just the bolt. It takes the current text color, Zapy orange by default. */
export function ZapyBolt({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={cx("shrink-0", unless(className, "size-", "size-7"), unless(className, "text-", "text-brand-to"), className)}>
      <path d={BOLT_PATH} fill="currentColor" />
    </svg>
  );
}

/** App-icon style: a dark bolt on an orange tile. Used in the middle of the payment QR code. */
export function ZapyMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-[28%] bg-linear-to-br text-[#07070c] shadow-lg",
        unless(className, "size-", "size-10"),
        unless(className, "from-", "from-brand-from"),
        unless(className, "to-", "to-brand-to"),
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
 * A chrome Zapy coin for hero areas: polished silver with warm orange and turquoise
 * reflections, a ridged rim and a raised orange bolt. Pure CSS gradients. Decorative only.
 */
export function ZapyCoin({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "relative inline-flex shrink-0 items-center justify-center rounded-full",
        unless(className, "size-", "size-24"),
        // Ridged chrome edge: thin light and dark stripes around the rim.
        "bg-[repeating-conic-gradient(from_0deg,#f4f7f9_0deg_5deg,#9aa6b0_5deg_10deg)]",
        "shadow-[0_16px_36px_-12px_rgb(40_50_60/0.45),inset_0_-5px_8px_rgb(40_50_60/0.35)]",
        className,
      )}
    >
      {/* Face: polished metal (conic sweep) with colored reflections and a white highlight. */}
      <span
        className={cx(
          "absolute inset-[9%] rounded-full",
          "bg-[radial-gradient(circle_at_28%_22%,rgb(255_255_255/0.95),transparent_32%),radial-gradient(circle_at_82%_80%,rgb(110_225_210/0.55),transparent_45%),radial-gradient(circle_at_18%_85%,rgb(255_150_60/0.45),transparent_40%),radial-gradient(circle_at_80%_22%,rgb(255_110_180/0.4),transparent_38%),conic-gradient(from_210deg,#f7f9fb,#aab5be,#ffffff,#8d99a4,#eef2f5,#b7c1c9,#f7f9fb)]",
          "shadow-[inset_0_2px_3px_rgb(255_255_255/0.9),inset_0_-4px_8px_rgb(40_50_60/0.3)]",
        )}
      />
      <svg viewBox="0 0 64 64" className="relative size-[50%] drop-shadow-[0_1px_0_rgb(255_255_255/0.9)]">
        <defs>
          <linearGradient id="zapy-coin-bolt" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffb347" />
            <stop offset="1" stopColor="#ff4f98" />
          </linearGradient>
        </defs>
        <path d={BOLT_PATH} fill="url(#zapy-coin-bolt)" stroke="#5a2a00" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
