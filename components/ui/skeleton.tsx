import type { ComponentPropsWithRef } from "react";
import { cx } from "@/lib/ui/cx";

export type SkeletonProps = ComponentPropsWithRef<"div"> & { shape?: "text" | "block" | "circle" };

const shapes = {
  text: "h-4 w-full rounded-full",
  block: "h-24 w-full rounded-control",
  circle: "size-12 rounded-full",
};

/**
 * Decorative placeholder, hidden from screen readers. The container that is loading
 * should announce it, e.g. `<div role="status"><span className="sr-only">Loading</span>…`.
 */
export function Skeleton({ shape = "text", className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cx("animate-pulse bg-hover", shapes[shape], className)}
      {...props}
    />
  );
}
