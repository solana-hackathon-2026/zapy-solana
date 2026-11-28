import type { ComponentPropsWithRef, ReactNode } from "react";
import { cx } from "@/lib/ui/cx";

export type PageHeaderProps = Omit<ComponentPropsWithRef<"header">, "title"> & {
  title: string;
  description?: string;
  /** Buttons or links for the main actions of the page. */
  actions?: ReactNode;
};

export function PageHeader({ title, description, actions, className, ...props }: PageHeaderProps) {
  return (
    <header className={cx("flex flex-wrap items-end justify-between gap-3", className)} {...props}>
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
        {description && <p className="text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
