import type { ReactNode } from "react";
import { cx } from "@/lib/ui/cx";

export type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
};

/** Builds the ARIA attributes that tie a control to its hint, error and affixes. */
export function fieldAria(
  id: string,
  { hint, error }: Pick<FieldProps, "hint" | "error">,
  extraIds: Array<string | false | undefined> = [],
) {
  const describedBy = cx(...extraIds, !!hint && `${id}-hint`, !!error && `${id}-error`);
  return {
    "aria-describedby": describedBy || undefined,
    "aria-invalid": error ? true : undefined,
  };
}

/** Classes of the box around a control, shared by all form fields. */
export function controlBoxStyles(invalid: boolean) {
  return cx(
    "flex min-h-touch items-center gap-2 rounded-control border bg-control px-3",
    "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
    // Only the control itself: a disabled placeholder <option> must not dim the box.
    "has-[:is(input,select):disabled]:opacity-50",
    invalid ? "border-danger" : "border-control-line",
  );
}

/** Label, hint and error around a form control. */
export function Field({
  id,
  label,
  hint,
  error,
  className,
  children,
}: FieldProps & { id: string; className?: string; children: ReactNode }) {
  return (
    <div className={cx("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-fg-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  );
}
