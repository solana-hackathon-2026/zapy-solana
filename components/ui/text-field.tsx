import { useId, type ComponentPropsWithRef } from "react";
import { controlBoxStyles, Field, fieldAria, type FieldProps } from "./field";

export type TextFieldProps = Omit<ComponentPropsWithRef<"input">, "prefix"> &
  FieldProps & {
    /** Short text inside the box, before the value. */
    prefix?: string;
    /** Short text inside the box, after the value, such as "EUR". */
    suffix?: string;
  };

/** `className` applies to the wrapper; every other native prop goes to the input. */
export function TextField({
  label,
  hint,
  error,
  prefix,
  suffix,
  id,
  className,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const prefixId = prefix && `${inputId}-prefix`;
  const suffixId = suffix && `${inputId}-suffix`;

  return (
    <Field id={inputId} label={label} hint={hint} error={error} className={className}>
      <div className={controlBoxStyles(!!error)}>
        {prefix && (
          <span id={prefixId} className="text-fg-muted">
            {prefix}
          </span>
        )}
        {/* 16px text stops iOS from zooming in on focus. */}
        <input
          id={inputId}
          className="min-w-0 flex-1 self-stretch bg-transparent text-base outline-none placeholder:text-fg-muted"
          {...fieldAria(inputId, { hint, error }, [prefixId, suffixId])}
          {...props}
        />
        {suffix && (
          <span id={suffixId} className="text-fg-muted">
            {suffix}
          </span>
        )}
      </div>
    </Field>
  );
}
