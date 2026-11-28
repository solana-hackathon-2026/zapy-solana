import { cx } from "@/lib/ui/cx";

export type ButtonVariant = "primary" | "solid" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg";

export type ButtonStyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-button text-center font-semibold " +
  "transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 " +
  "disabled:hover:brightness-100";

const variants: Record<ButtonVariant, string> = {
  // The inset white line and soft drop shadow give the button a glossy, raised look.
  primary:
    "bg-linear-to-b from-accent-from to-accent-to text-on-accent " +
    "shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_8px_20px_-8px_var(--glass-shadow)]",
  // One flat, strong color: dark on the light theme, light on the dark one.
  solid: "bg-fg text-bg",
  secondary: "border border-control-line bg-control text-fg enabled:hover:bg-hover",
  ghost: "text-fg hover:bg-hover",
  danger: "bg-danger text-on-danger",
};

// Both sizes are at least 44px tall.
const sizes: Record<ButtonSize, string> = {
  md: "min-h-touch min-w-touch px-4 py-2 text-sm",
  lg: "min-h-12 min-w-12 px-6 py-3 text-base",
};

/** Shared look of `Button` and `ButtonLink`. */
export function buttonStyles({ variant = "primary", size = "md", className }: ButtonStyleProps = {}) {
  return cx(base, variants[variant], sizes[size], className);
}
