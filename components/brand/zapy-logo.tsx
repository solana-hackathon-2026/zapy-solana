import type { ComponentPropsWithRef, ReactNode } from "react";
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
 * A rose gold coin: a ridged rim and a polished face, pure CSS gradients. It shows the Zapy
 * bolt, or `children` when given, such as a currency ticker. Decorative only.
 */
export function ZapyCoin({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "relative inline-grid shrink-0 place-items-center rounded-full",
        unless(className, "size-", "size-24"),
        "bg-[repeating-conic-gradient(from_0deg,#f6d3c4_0deg_5deg,#b8776c_5deg_10deg)]",
        "shadow-[0_10px_24px_-10px_rgb(90_40_40/0.55),inset_0_-3px_6px_rgb(90_40_40/0.35)]",
        className,
      )}
    >
      <span
        className={cx(
          "absolute inset-[9%] grid place-items-center rounded-full",
          "bg-[radial-gradient(circle_at_30%_22%,rgb(255_255_255/0.9),transparent_34%),conic-gradient(from_210deg,#f9d9cb,#d99a8a,#fbe3d8,#c47f73,#f4cbbb,#e0a594,#f9d9cb)]",
          "shadow-[inset_0_2px_3px_rgb(255_255_255/0.85),inset_0_-3px_6px_rgb(90_40_40/0.3)]",
        )}
      >
        {children ?? (
          <svg viewBox="0 0 64 64" className="size-[58%]">
            <path d={BOLT_PATH} fill="#7a3b36" stroke="#fbe3d8" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        )}
      </span>
    </span>
  );
}
