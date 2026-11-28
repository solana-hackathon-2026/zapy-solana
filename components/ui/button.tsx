import type { ComponentPropsWithRef } from "react";
import { buttonStyles, type ButtonStyleProps } from "./button-styles";

export type ButtonProps = ComponentPropsWithRef<"button"> &
  ButtonStyleProps & {
    /** Shows a spinner and blocks clicks while an action is running. */
    loading?: boolean;
  };

export function Button({
  variant,
  size,
  className,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      )}
      {children}
    </button>
  );
}
