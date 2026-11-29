import { useId, type ComponentPropsWithRef } from "react";
import { controlBoxStyles, Field, fieldAria, type FieldProps } from "./field";

export type SelectOption = { value: string; label: string };

export type SelectProps = Omit<ComponentPropsWithRef<"select">, "children"> &
  FieldProps & {
    options: SelectOption[];
    /** First, non selectable entry shown while there is no value. */
    placeholder?: string;
  };

/** Native select, so phones show their own picker. */
export function Select({
  label,
  hint,
  error,
  options,
  placeholder,
  id,
  className,
  value,
  defaultValue,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <Field id={selectId} label={label} hint={hint} error={error} className={className}>
      <div className={controlBoxStyles(!!error)}>
        <select
          id={selectId}
          className="min-w-0 flex-1 appearance-none self-stretch bg-transparent text-base outline-none"
          value={value}
          defaultValue={defaultValue ?? (value === undefined && placeholder ? "" : undefined)}
          {...fieldAria(selectId, { hint, error })}
          {...props}
        >
          {placeholder && (
            <option value="" disabled className="bg-bg text-fg">
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} className="bg-bg text-fg">
              {option.label}
            </option>
          ))}
        </select>
        <span aria-hidden="true" className="pointer-events-none text-fg-muted">
          ▾
        </span>
      </div>
    </Field>
  );
}
