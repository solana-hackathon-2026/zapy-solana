import type { ComponentPropsWithRef } from "react";
import { cx } from "@/lib/ui/cx";

export type GlassCardProps = ComponentPropsWithRef<"div"> & {
  as?: "div" | "section" | "article";
  /** "tax" is only for content of the tax folder. */
  tone?: "default" | "tax";
};

export function GlassCard({ as: Tag = "div", tone = "default", className, ...props }: GlassCardProps) {
  return (
    <Tag
      className={cx("glass relative rounded-card p-4 md:p-6", tone === "tax" && "border-tax!", className)}
      {...props}
    />
  );
}
