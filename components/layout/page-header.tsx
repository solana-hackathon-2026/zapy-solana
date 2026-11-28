"use client";

import type { ComponentPropsWithRef, ReactNode } from "react";
import { cx } from "@/lib/ui/cx";
import { DemoChip } from "./demo-mode";
import { SmsNotice } from "./sms-notice";
import { useSmsStatus } from "./sms-status";

export type PageHeaderProps = Omit<ComponentPropsWithRef<"header">, "title"> & {
  title: string;
  description?: string;
  /** Buttons or links for the main actions of the page. */
  actions?: ReactNode;
  /** The bold display font (Bungee), for the Home title. */
  display?: boolean;
};

/**
 * The page title in a compact glass bar at the top of the page. When text messages are not live,
 * the bar says so on the right, in brackets.
 */
export function PageHeader({ title, description, actions, display = false, className, ...props }: PageHeaderProps) {
  const sms = useSmsStatus();
  return (
    <header className={cx("flex flex-col gap-2", className)} {...props}>
      <div className="glass relative flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 rounded-full py-2 pr-3 pl-6">
        <h1
          className={cx(
            display
              ? "bg-linear-to-r from-brand-from to-brand-to bg-clip-text font-display text-3xl tracking-wide text-transparent drop-shadow-[0_2px_0_rgb(0_0_0/0.12)]"
              : "text-2xl font-bold",
          )}
        >
          {title}
        </h1>
        <span className="mr-auto">
          <SmsNotice status={sms} compact />
        </span>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        <DemoChip />
      </div>
      {description && <p className="px-6 text-fg-muted">{description}</p>}
    </header>
  );
}
