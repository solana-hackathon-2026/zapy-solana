import Link from "next/link";
import type { ComponentProps } from "react";
import { buttonStyles, type ButtonStyleProps } from "./button-styles";

export type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyleProps;

/** A real link that looks like a button. Use it to navigate; use `Button` for actions. */
export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonStyles({ variant, size, className })} {...props} />;
}
