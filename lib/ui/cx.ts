/** Joins class names, skipping falsy values. It does not resolve conflicting utilities. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
