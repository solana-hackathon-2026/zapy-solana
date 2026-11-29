// Windows has no flag emoji and shows the two country letters instead.
const names: Record<string, string> = { "+34": "🇪🇸 +34" };

export const prefixOptions = (prefixes: string[]) =>
  prefixes.map((value) => ({ value, label: names[value] ?? value }));

/**
 * The number to send: the chosen prefix and what was typed. A number typed or autofilled with
 * its own prefix (`+34…` or `0034…`) wins over the chosen one.
 */
export function fullPhone(prefix: string, typed: string): string {
  const number = typed.trim();
  if (number.startsWith("+")) return number;
  if (number.startsWith("00")) return `+${number.slice(2)}`;
  return `${prefix} ${number}`;
}
