/** Joins class names, skipping falsy values. It does not resolve conflicting utilities. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

const TEXT_SIZES = new Set(["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "left", "center", "right"]);

/**
 * True when `className` already sets the utility `prefix` (e.g. "size-", "from-"), at any breakpoint.
 * Components use it to drop their default instead of letting two utilities fight, because `cx` does not merge.
 * "text-" counts only colors, not sizes or alignment.
 */
export function hasUtility(className: string | undefined, prefix: string): boolean {
  return (className ?? "").split(/\s+/).some((token) => {
    const utility = token.split(":").pop() ?? "";
    if (!utility.startsWith(prefix)) return false;
    return prefix !== "text-" || !TEXT_SIZES.has(utility.slice(5));
  });
}

/** `fallback` unless `className` already sets the utility `prefix`. */
export const unless = (className: string | undefined, prefix: string, fallback: string) =>
  hasUtility(className, prefix) ? false : fallback;
