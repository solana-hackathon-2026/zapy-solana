import type { ComponentPropsWithRef } from "react";
import { cx } from "@/lib/ui/cx";

export type AlertTone = "info" | "success" | "warning" | "error";

export type AlertProps = ComponentPropsWithRef<"div"> & {
  tone?: AlertTone;
  title?: string;
};

const tones: Record<AlertTone, { label: string; icon: string; color: string }> = {
  info: { label: "Information", icon: "ℹ", color: "text-info" },
  success: { label: "Success", icon: "✓", color: "text-success" },
  warning: { label: "Warning", icon: "⚠", color: "text-warning" },
  error: { label: "Error", icon: "✕", color: "text-danger" },
};

/** Inline message. Errors interrupt screen readers; the other tones wait their turn. */
export function Alert({ tone = "info", title, className, children, ...props }: AlertProps) {
  const { label, icon, color } = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx("glass relative flex gap-3 rounded-control p-4", className)}
      {...props}
    >
      <span aria-hidden="true" className={cx("font-bold", color)}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <span className="sr-only">{label}: </span>
        {title && <p className={cx("font-semibold", color)}>{title}</p>}
        <div className="text-sm">{children}</div>
      </div>
    </div>
  );
}
