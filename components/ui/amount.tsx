import type { ComponentPropsWithRef } from "react";
import { cx } from "@/lib/ui/cx";
import { formatAmount, type Currency } from "@/lib/ui/format-amount";

export type AmountProps = Omit<ComponentPropsWithRef<"span">, "children"> & {
  /** Integer amount: cents for EUR and MXN, base units (6 decimals) for USDC. */
  units: bigint;
  currency: Currency;
  locale?: string;
};

export function Amount({ units, currency, locale, className, ...props }: AmountProps) {
  return (
    <span className={cx("tabular-nums", className)} {...props}>
      {formatAmount(units, currency, locale)}
    </span>
  );
}
