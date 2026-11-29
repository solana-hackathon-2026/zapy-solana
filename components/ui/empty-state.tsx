import type { ComponentPropsWithRef, ReactNode } from "react";
import { cx } from "@/lib/ui/cx";
import { GlassCard } from "./glass-card";

export type EmptyStateProps = Omit<ComponentPropsWithRef<"div">, "title"> & {
  title: string;
  description?: string;
  /** Usually a `Button` or `ButtonLink`. */
  action?: ReactNode;
  /** Decorative only. */
  icon?: ReactNode;
  headingLevel?: 2 | 3;
  tone?: "default" | "tax";
};

export function EmptyState({
  title,
  description,
  action,
  icon,
  headingLevel = 2,
  className,
  ...props
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <GlassCard className={cx("flex flex-col items-center gap-3 py-8 text-center", className)} {...props}>
      {icon && (
        <span aria-hidden="true" className="text-fg-muted">
          {icon}
        </span>
      )}
      <Heading className="text-xl font-semibold">{title}</Heading>
      {description && <p className="max-w-sm text-fg-muted">{description}</p>}
      {action}
    </GlassCard>
  );
}
