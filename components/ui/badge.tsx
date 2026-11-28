import type { ComponentPropsWithRef } from "react";
import { cx } from "@/lib/ui/cx";
import type { BadgeTone } from "@/lib/ui/tones";

export type BadgeProps = ComponentPropsWithRef<"span"> & { tone?: BadgeTone };

const tones: Record<BadgeTone, string> = {
  neutral: "bg-fg-muted/12 text-fg-muted",
  info: "bg-info/12 text-info",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
  tax: "bg-tax/12 text-tax",
};

/** Always give it a text: color alone must never carry the meaning. */
export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full border border-current/30 px-3 py-1 text-xs font-semibold",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
